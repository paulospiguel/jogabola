"use server";

import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { couponRedemptions, coupons, user as userTable } from "@/db/schema";
import { type AuthUser, withAuthAction } from "@/lib/action-helpers";
import {
  checkCouponRedeemable,
  couponAccessEnd,
  generateCouponCode,
  normalizeCouponCode,
} from "@/lib/coupons";
import { getCouponAccessEnd, temporaryAccessEnd } from "@/lib/plan-access";
import { isPlatformAdminEmail } from "@/lib/platform-admin";
import type { ActionResult } from "@/types/common";

function audit(actor: AuthUser, action: string, details: object) {
  console.info(
    JSON.stringify({
      event: "coupon_audit",
      action,
      actorId: actor.id,
      ...details,
    }),
  );
}

async function requireAdmin(user: AuthUser): Promise<boolean> {
  if (!isPlatformAdminEmail(user.email)) return false;
  const [row] = await db
    .select({ verified: userTable.emailVerified })
    .from(userTable)
    .where(eq(userTable.id, user.id))
    .limit(1);
  return row?.verified === true;
}

const forbidden = { success: false, error: { code: "FORBIDDEN" } } as const;

export const createCoupon = withAuthAction(
  z.object({
    durationDays: z.number().int().min(1).max(365),
    maxRedemptions: z.number().int().min(1).max(10_000),
    redeemBy: z.coerce.date().nullable().optional(),
    note: z.string().trim().max(200).optional(),
  }),
  async (user, input) => {
    if (!(await requireAdmin(user))) return forbidden;
    const [created] = await db
      .insert(coupons)
      .values({
        code: generateCouponCode(),
        durationDays: input.durationDays,
        maxRedemptions: input.maxRedemptions,
        redeemBy: input.redeemBy ?? null,
        note: input.note || null,
      })
      .returning({ id: coupons.id, code: coupons.code });
    audit(user, "create", { couponId: created.id, ...input });
    return { success: true, data: created };
  },
);

export const revokeCoupon = withAuthAction(
  z.object({ couponId: z.number().int().positive() }),
  async (user, { couponId }) => {
    if (!(await requireAdmin(user))) return forbidden;
    await db
      .update(coupons)
      .set({ revokedAt: new Date() })
      .where(eq(coupons.id, couponId));
    audit(user, "revoke", { couponId });
    return { success: true, data: { revoked: true } };
  },
);

export const listCoupons = withAuthAction(z.any(), async user => {
  if (!(await requireAdmin(user))) return forbidden;
  const rows = await db
    .select({
      id: coupons.id,
      code: coupons.code,
      durationDays: coupons.durationDays,
      maxRedemptions: coupons.maxRedemptions,
      redeemBy: coupons.redeemBy,
      note: coupons.note,
      revokedAt: coupons.revokedAt,
      createdAt: coupons.createdAt,
      redemptions: count(couponRedemptions.id),
    })
    .from(coupons)
    .leftJoin(couponRedemptions, eq(couponRedemptions.couponId, coupons.id))
    .groupBy(coupons.id)
    .orderBy(desc(coupons.createdAt));
  return { success: true, data: rows };
});

export const redeemCoupon = withAuthAction(
  z.object({ code: z.string().trim().min(4).max(32) }),
  async (user, { code }): Promise<ActionResult<{ accessEndsAt: Date }>> => {
    const normalized = normalizeCouponCode(code);
    const now = new Date();

    return db.transaction(async tx => {
      // Locking the coupon row serializes concurrent redemptions, so the
      // limit cannot be exceeded and a repeat cannot add days twice.
      const [coupon] = await tx
        .select()
        .from(coupons)
        .where(eq(coupons.code, normalized))
        .for("update");
      if (!coupon)
        return { success: false, error: { code: "COUPON_NOT_FOUND" } };

      const [[{ value: redemptionCount }], [existing]] = await Promise.all([
        tx
          .select({ value: count() })
          .from(couponRedemptions)
          .where(eq(couponRedemptions.couponId, coupon.id)),
        tx
          .select({ id: couponRedemptions.id })
          .from(couponRedemptions)
          .where(
            and(
              eq(couponRedemptions.couponId, coupon.id),
              eq(couponRedemptions.userId, user.id),
            ),
          )
          .limit(1),
      ]);

      const blocked = checkCouponRedeemable(
        {
          revokedAt: coupon.revokedAt,
          redeemBy: coupon.redeemBy,
          maxRedemptions: coupon.maxRedemptions,
          redemptionCount,
          alreadyRedeemedByUser: Boolean(existing),
        },
        now,
      );
      if (blocked) return { success: false, error: { code: blocked } };

      const [account] = await tx
        .select({ trialEndsAt: userTable.trialEndsAt })
        .from(userTable)
        .where(eq(userTable.id, user.id))
        .for("no key update");
      const current = temporaryAccessEnd({
        planTier: "free",
        trialEndsAt: account?.trialEndsAt,
        couponEndsAt: await getCouponAccessEnd(tx, user.id),
        now,
      });
      const accessEndsAt = couponAccessEnd(now, current, coupon.durationDays);

      await tx.insert(couponRedemptions).values({
        couponId: coupon.id,
        userId: user.id,
        accessEndsAt,
      });
      return { success: true, data: { accessEndsAt } };
    });
  },
);

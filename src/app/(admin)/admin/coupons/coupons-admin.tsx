"use client";

import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { createCoupon, revokeCoupon } from "@/actions/coupons.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Row = {
  id: number;
  code: string;
  durationDays: number;
  maxRedemptions: number;
  redeemBy: string | null;
  note: string | null;
  revokedAt: string | null;
  redemptions: number;
};

export function CouponsAdmin({ coupons }: { coupons: Row[] }) {
  const t = useTranslations("adminCoupons");
  const format = useFormatter();
  const router = useRouter();
  const [days, setDays] = useState(30);
  const [max, setMax] = useState(1);
  const [redeemBy, setRedeemBy] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function create() {
    startTransition(async () => {
      const result = await createCoupon({
        durationDays: days,
        maxRedemptions: max,
        redeemBy: redeemBy ? new Date(`${redeemBy}T23:59:59`) : null,
        note,
      });
      setMessage(
        result.success ? t("created", { code: result.data.code }) : t("error"),
      );
      if (result.success) router.refresh();
    });
  }

  function revoke(couponId: number) {
    startTransition(async () => {
      await revokeCoupon({ couponId });
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={event => {
          event.preventDefault();
          create();
        }}
      >
        <label htmlFor="coupon-days" className="grid gap-1 text-sm font-bold">
          {t("days")}
          <Input
            id="coupon-days"
            type="number"
            min={1}
            max={365}
            value={days}
            onChange={event => setDays(Number(event.target.value))}
          />
        </label>
        <label htmlFor="coupon-max" className="grid gap-1 text-sm font-bold">
          {t("max")}
          <Input
            id="coupon-max"
            type="number"
            min={1}
            value={max}
            onChange={event => setMax(Number(event.target.value))}
          />
        </label>
        <label
          htmlFor="coupon-redeem-by"
          className="grid gap-1 text-sm font-bold"
        >
          {t("redeemBy")}
          <Input
            id="coupon-redeem-by"
            type="date"
            value={redeemBy}
            onChange={event => setRedeemBy(event.target.value)}
          />
        </label>
        <label htmlFor="coupon-note" className="grid gap-1 text-sm font-bold">
          {t("note")}
          <Input
            id="coupon-note"
            value={note}
            maxLength={200}
            onChange={event => setNote(event.target.value)}
          />
        </label>
        <Button
          type="submit"
          disabled={pending}
          className="min-h-11 sm:col-span-2"
        >
          {t("create")}
        </Button>
        <p aria-live="polite" className="text-sm font-bold sm:col-span-2">
          {message}
        </p>
      </form>

      {coupons.length === 0 ? (
        <p className="text-sm opacity-70">{t("empty")}</p>
      ) : (
        <ul className="divide-y">
          {coupons.map(coupon => (
            <li key={coupon.id} className="flex items-center gap-3 py-3">
              <div className="flex-1">
                <p className="font-mono text-lg font-extrabold">
                  {coupon.code}
                </p>
                <p className="text-sm opacity-70">
                  {[
                    `${coupon.durationDays}d`,
                    t("uses", {
                      used: coupon.redemptions,
                      max: coupon.maxRedemptions,
                    }),
                    coupon.redeemBy
                      ? t("expires", {
                          date: format.dateTime(new Date(coupon.redeemBy), {
                            dateStyle: "medium",
                          }),
                        })
                      : null,
                    coupon.note,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              {coupon.revokedAt ? (
                <span className="text-sm font-bold">{t("revoked")}</span>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => revoke(coupon.id)}
                  className="min-h-11"
                >
                  {t("revoke")}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

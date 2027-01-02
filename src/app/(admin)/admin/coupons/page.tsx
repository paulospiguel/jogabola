import { getTranslations } from "next-intl/server";
import { listCoupons } from "@/actions/coupons.actions";
import { CouponsAdmin } from "./coupons-admin";

export default async function AdminCouponsPage() {
  const t = await getTranslations("adminCoupons");
  const result = await listCoupons({});
  const rows = result.success ? (result.data as CouponRow[]) : [];
  return (
    <>
      <h1 className="text-2xl font-extrabold">{t("title")}</h1>
      <p className="mt-1 mb-6 text-sm opacity-70">{t("subtitle")}</p>
      <CouponsAdmin
        coupons={rows.map(row => ({
          ...row,
          redeemBy: row.redeemBy ? new Date(row.redeemBy).toISOString() : null,
          revokedAt: row.revokedAt
            ? new Date(row.revokedAt).toISOString()
            : null,
        }))}
      />
    </>
  );
}

type CouponRow = {
  id: number;
  code: string;
  durationDays: number;
  maxRedemptions: number;
  redeemBy: Date | null;
  note: string | null;
  revokedAt: Date | null;
  redemptions: number;
};

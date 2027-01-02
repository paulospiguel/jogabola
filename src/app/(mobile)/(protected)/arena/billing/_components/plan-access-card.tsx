"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { redeemCoupon } from "@/actions/coupons.actions";
import { chooseActiveTeams } from "@/actions/plan-access.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const COUPON_ERRORS = [
  "COUPON_NOT_FOUND",
  "COUPON_REVOKED",
  "COUPON_EXPIRED",
  "COUPON_EXHAUSTED",
  "COUPON_ALREADY_USED",
];

export interface PlanAccessCardProps {
  /** ISO date when temporary full access ends, or null if there is none. */
  accessEndsAt: string | null;
  teamLimit: number;
  teams: { id: number; name: string; frozen: boolean }[];
}

export function PlanAccessCard({
  accessEndsAt,
  teamLimit,
  teams,
}: PlanAccessCardProps) {
  const t = useTranslations("planAccess");
  const format = useFormatter();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [active, setActive] = useState<number[]>(
    teams.filter(team => !team.frozen).map(team => team.id),
  );
  const [pending, startTransition] = useTransition();
  const over = teams.length > teamLimit;
  const date = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: "long" });

  function redeem() {
    startTransition(async () => {
      const result = await redeemCoupon({ code });
      if (result.success) {
        setCode("");
        setMessage({
          ok: true,
          text: t("coupon.success", {
            date: date(new Date(result.data.accessEndsAt).toISOString()),
          }),
        });
        window.location.reload();
        return;
      }
      setMessage({
        ok: false,
        text: COUPON_ERRORS.includes(result.error.code)
          ? t(`coupon.errors.${result.error.code}`)
          : t("coupon.errors.GENERIC"),
      });
    });
  }

  function saveTeams() {
    startTransition(async () => {
      const result = await chooseActiveTeams({ teamIds: active });
      setMessage(
        result.success
          ? { ok: true, text: t("teams.saved") }
          : { ok: false, text: t("teams.error", { limit: teamLimit }) },
      );
      if (result.success) window.location.reload();
    });
  }

  function toggle(id: number) {
    setActive(current =>
      current.includes(id) ? current.filter(x => x !== id) : [...current, id],
    );
  }

  return (
    <section className="mb-5 space-y-4 rounded-arena-card border border-arena-border bg-arena-surface p-4">
      <div>
        <p className="text-arena-meta font-extrabold tracking-widest text-arena-text-muted uppercase">
          {t("title")}
        </p>
        <p className="mt-1 text-arena-body text-arena-text">
          {accessEndsAt
            ? t("activeUntil", { date: date(accessEndsAt) })
            : t("none")}
        </p>
      </div>

      <form
        className="flex gap-2"
        onSubmit={event => {
          event.preventDefault();
          redeem();
        }}
      >
        <Input
          value={code}
          onChange={event => setCode(event.target.value)}
          placeholder={t("coupon.placeholder")}
          aria-label={t("coupon.label")}
          autoCapitalize="characters"
          autoComplete="off"
          className="min-h-11 uppercase"
        />
        <Button
          type="submit"
          disabled={pending || code.trim().length < 4}
          className="press min-h-11 rounded-full font-extrabold"
        >
          {t("coupon.apply")}
        </Button>
      </form>

      {over && (
        <div className="space-y-2">
          <p className="text-arena-body font-bold text-arena-text">
            {t("teams.title")}
          </p>
          <p className="text-arena-body text-arena-text-sec">
            {t("teams.hint", { limit: teamLimit })}
          </p>
          <ul className="space-y-1">
            {teams.map(team => (
              <li key={team.id}>
                <label className="flex min-h-11 items-center gap-3 rounded-arena-card px-2">
                  <input
                    type="checkbox"
                    checked={active.includes(team.id)}
                    onChange={() => toggle(team.id)}
                    className="size-5"
                  />
                  <span className="flex-1 text-arena-body text-arena-text">
                    {team.name}
                  </span>
                  {team.frozen && (
                    <span className="text-arena-meta font-bold text-arena-warning">
                      {t("teams.readOnly")}
                    </span>
                  )}
                </label>
              </li>
            ))}
          </ul>
          <Button
            type="button"
            onClick={saveTeams}
            disabled={pending || active.length !== teamLimit}
            className="press min-h-11 rounded-full font-extrabold"
          >
            {t("teams.save", { count: active.length, limit: teamLimit })}
          </Button>
        </div>
      )}

      <p aria-live="polite" className="min-h-5 text-arena-body">
        {message && (
          <span
            className={
              message.ok
                ? "font-bold text-arena-primary"
                : "font-bold text-arena-danger"
            }
          >
            {message.text}
          </span>
        )}
      </p>
    </section>
  );
}

"use client";

import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useState, useTransition } from "react";
import { setTeamFinePolicy, waiveTeamFine } from "@/actions/fines.actions";
import { Cta } from "@/components/arena/cta";
import { ArenaField, ArenaInput } from "@/components/arena/form-field";
import { resolvePaymentIntlLocale } from "@/lib/payment-status";

interface FineRow {
  id: number;
  name: string;
  event: string;
  amount: number;
  currency: string;
}

export function FinePolicyForm({
  teamId,
  amount,
  pending,
}: {
  teamId: number;
  amount: number;
  pending: FineRow[];
}) {
  const t = useTranslations("finePolicy");
  const locale = useLocale();
  const workflow = useTranslations("callupWorkflow");
  const [busy, start] = useTransition();
  const [feedback, setFeedback] = useState<
    "saved" | "waived" | "failed" | null
  >(null);

  function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("fine");
    const cents = Math.round(Number(String(value).replace(",", ".")) * 100);
    start(async () => {
      const result = await setTeamFinePolicy({ teamId, amount: cents }).catch(
        () => null,
      );
      setFeedback(result?.success ? "saved" : "failed");
    });
  }

  return (
    <div className="space-y-4">
      <form
        className="flex flex-col items-start gap-3 rounded-arena-card border border-arena-border bg-arena-surface p-4"
        onSubmit={update}
      >
        <p className="text-arena-text-sec">{t("hint")}</p>
        <ArenaField className="max-w-xs" label={t("amount")}>
          <ArenaInput
            name="fine"
            type="number"
            min="0"
            max="21474836.47"
            step="0.01"
            required
            defaultValue={(amount / 100).toFixed(2)}
          />
        </ArenaField>
        <Cta type="submit" size="md" disabled={busy}>
          {t("save")}
        </Cta>
      </form>
      {feedback === "failed" ? (
        <p role="alert">{t(feedback)}</p>
      ) : (
        feedback && <output>{t(feedback)}</output>
      )}
      <section className="space-y-2">
        <h2 className="font-display text-arena-section font-bold">
          {t("pending")}
        </h2>
        {pending.length === 0 && (
          <p className="text-arena-text-sec">{t("empty")}</p>
        )}
        {pending.length > 0 && (
          <ul className="grid gap-2">
            {pending.map(fine => (
              <li
                key={fine.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-arena-control border border-arena-border bg-arena-surface p-3"
              >
                <div>
                  <strong>{fine.name || workflow("unnamedAthlete")}</strong>
                  <p className="text-arena-text-sec">
                    {fine.event} ·{" "}
                    {new Intl.NumberFormat(resolvePaymentIntlLocale(locale), {
                      style: "currency",
                      currency: fine.currency,
                    }).format(fine.amount / 100)}
                  </p>
                </div>
                <Cta
                  size="md"
                  variant="secondary"
                  disabled={busy}
                  onClick={() =>
                    start(async () => {
                      const result = await waiveTeamFine({
                        teamId,
                        fineId: fine.id,
                      }).catch(() => null);
                      setFeedback(result?.success ? "waived" : "failed");
                    })
                  }
                >
                  {t("waive")}
                </Cta>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

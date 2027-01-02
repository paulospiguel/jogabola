"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { markPaymentManually } from "@/actions/payments/payments.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Loader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";

const METHOD_VALUES = ["cash", "mbway", "transfer", "other"] as const;
type ManualMethod = (typeof METHOD_VALUES)[number];

interface ManualMarkPaidSheetProps {
  eventId: number;
  athleteId: string;
  athleteName: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function ManualMarkPaidSheet({
  eventId,
  athleteId,
  athleteName,
  onClose,
  onSuccess,
}: ManualMarkPaidSheetProps) {
  const t = useTranslations("manualMarkPaid");
  const [method, setMethod] = useState<ManualMethod>("cash");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSave() {
    setSaving(true);
    setError("");
    const res = await markPaymentManually(
      eventId,
      athleteId,
      method,
      note.trim() || undefined,
    );
    setSaving(false);
    if (res.success) {
      onSuccess();
      onClose();
    } else {
      setError(res.error ?? t("errors.registerPayment"));
    }
  }

  return (
    <BottomSheet title={t("title")} onClose={onClose}>
      <div className="flex flex-col gap-5 p-5 pb-8">
        {/* Athlete name */}
        <div className="rounded-arena-control border border-arena-border bg-arena-surface px-4 py-3">
          <p className="text-arena-label font-bold uppercase tracking-wider text-arena-text-muted">
            {t("athlete")}
          </p>
          <p className="mt-0.5 text-arena-body font-bold text-arena-text">
            {athleteName}
          </p>
        </div>

        {error && (
          <div className="rounded-arena-control bg-arena-danger/10 p-3 text-arena-body text-arena-danger">
            {error}
          </div>
        )}

        {/* Method selector */}
        <div className="flex flex-col gap-2">
          <p className="text-arena-label font-bold uppercase tracking-wider text-arena-text-muted">
            {t("method")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {METHOD_VALUES.map(value => (
              <button
                key={value}
                type="button"
                onClick={() => setMethod(value)}
                className={cn(
                  "rounded-arena-control border px-3 py-2.5 text-left text-arena-body font-semibold transition-all",
                  method === value
                    ? "border-arena-primary bg-arena-primary/10 text-arena-primary"
                    : "border-arena-border bg-arena-surface text-arena-text-sec hover:border-arena-primary/30",
                )}
              >
                {t(`methods.${value}`)}
              </button>
            ))}
          </div>
        </div>

        {/* Optional note */}
        <div className="flex flex-col gap-1.5">
          <p className="text-arena-label font-bold uppercase tracking-wider text-arena-text-muted">
            {t("note")}
          </p>
          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder={t("notePlaceholder")}
            rows={2}
            maxLength={200}
            className="w-full resize-none rounded-arena-control border border-arena-border bg-arena-bg-sec/50 px-3.5 py-3 text-arena-body text-arena-text placeholder:text-arena-text-muted outline-none transition-all focus:border-arena-primary focus:ring-2 focus:ring-arena-primary/10"
          />
        </div>

        <button
          aria-busy={saving}
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="flex h-[50px] w-full items-center justify-center gap-2 rounded-arena-card bg-arena-success text-arena-body font-bold text-white transition-all hover:bg-arena-success/90 disabled:opacity-60"
        >
          {saving && <Loader className="size-4.5" />}
          {t("confirm")}
        </button>
      </div>
    </BottomSheet>
  );
}

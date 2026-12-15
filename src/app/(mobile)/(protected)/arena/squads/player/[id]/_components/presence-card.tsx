"use client";

import { Check, Clock, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { cn } from "@/lib/utils";

interface HistoryItem {
  id: number;
  status: string;
}

const FORM_STYLE: Record<string, { cls: string; icon: React.ReactNode }> = {
  [ATTENDANCE_STATUS.CONFIRMED]: {
    cls: "border-arena-success/40 bg-arena-success/15 text-arena-success",
    icon: <Check size={12} strokeWidth={2} />,
  },
  [ATTENDANCE_STATUS.RESERVE]: {
    cls: "border-arena-warning/40 bg-arena-warning/15 text-arena-warning",
    icon: <Clock size={12} strokeWidth={2} />,
  },
  [ATTENDANCE_STATUS.REJECTED]: {
    cls: "border-arena-danger/40 bg-arena-danger/15 text-arena-danger",
    icon: <X size={12} strokeWidth={2} />,
  },
};

export function PresenceCard({ history }: { history: HistoryItem[] }) {
  const t = useTranslations("arenaAthleteProfile.presence");

  const total = history.length;
  const count = (status: string) =>
    history.filter(h => h.status === status).length;
  const confirmed = count(ATTENDANCE_STATUS.CONFIRMED);
  const reserve = count(ATTENDANCE_STATUS.RESERVE);
  const refused = count(ATTENDANCE_STATUS.REJECTED);
  const rate = total > 0 ? Math.round((confirmed / total) * 100) : null;

  // History arrives newest first; the form strip reads oldest → newest.
  const form = history.slice(0, 5).reverse();

  const cells = [
    { label: t("confirmed"), value: confirmed },
    { label: t("reserve"), value: reserve },
    { label: t("refused"), value: refused },
  ];

  return (
    <div className="rounded-[16px] border border-arena-border bg-arena-surface p-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.1em] text-arena-text-muted">
            {t("rate")}
          </p>
          <p className="mt-1 text-[32px] font-black leading-none tabular-nums text-arena-text">
            {rate == null ? "—" : `${rate}%`}
          </p>
        </div>

        {form.length > 0 && (
          <div className="text-right">
            <p className="mb-1.5 text-[10px] font-black uppercase tracking-[0.1em] text-arena-text-muted">
              {t("form")}
            </p>
            <ul className="flex justify-end gap-1.5">
              {form.map(item => {
                const style = FORM_STYLE[item.status];
                return (
                  <li
                    key={item.id}
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full border",
                      style?.cls ??
                        "border-arena-border bg-arena-surface-el text-arena-text-muted",
                    )}
                  >
                    {style?.icon}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 divide-x divide-arena-border overflow-hidden rounded-[12px] border border-arena-border bg-arena-bg/40">
        {cells.map(cell => (
          <div
            key={cell.label}
            className="flex flex-col items-center gap-0.5 py-3"
          >
            <span className="text-[18px] font-black tabular-nums text-arena-text">
              {cell.value}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-arena-text-muted">
              {cell.label}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] font-medium text-arena-text-muted">
        {t("footnote", { total })}
      </p>
    </div>
  );
}

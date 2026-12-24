"use client";

import { Check, Clock, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatArenaDate } from "@/lib/arena-date";
import { cn } from "@/lib/utils";
import { responseKey } from "../../../_utils/responses";

function shortDate(raw: string | Date, locale: string) {
  return formatArenaDate(raw, locale, { showTime: false, showYear: true });
}

interface AthleteHistoryRowProps {
  item: { id: number; title: string; startsAt: string | Date; status: string };
  index: number;
}

export function AthleteHistoryRow({ item, index }: AthleteHistoryRowProps) {
  const t = useTranslations("arenaAthleteProfile");
  const locale = useLocale();

  const statusMap: Record<
    string,
    { label: string; icon: React.ReactNode; cls: string }
  > = {
    confirmed: {
      label: t("attendanceStatus.confirmed"),
      icon: <Check size={10} strokeWidth={2.5} />,
      cls: "border-arena-success/25 bg-arena-success/10 text-arena-success",
    },
    refused: {
      label: t("attendanceStatus.refused"),
      icon: <X size={10} strokeWidth={2.5} />,
      cls: "border-arena-danger/25 bg-arena-danger/10 text-arena-danger",
    },
    reserve: {
      label: t("attendanceStatus.reserve"),
      icon: <Clock size={10} strokeWidth={2.5} />,
      cls: "border-arena-warning/25 bg-arena-warning/10 text-arena-warning",
    },
  };

  const response = responseKey(item.status);
  const badge = statusMap[response] ?? {
    label: t(`attendanceStatus.${response}`),
    icon: null,
    cls: "border-arena-border bg-arena-surface-el text-arena-text-muted",
  };

  return (
    <div
      className="sq-history-row"
      style={{ animationDelay: `${index * 30}ms` }}
    >
      <div className="min-w-0 flex-1">
        <span className="block text-arena-section font-bold text-arena-text">
          {item.title}
        </span>
        <span className="mt-0.5 block text-arena-body font-medium text-arena-text-muted">
          {shortDate(item.startsAt, locale)}
        </span>
      </div>
      <span
        className={cn(
          "inline-flex max-w-[48%] items-center gap-1 rounded-arena-badge border px-2 py-1 text-arena-body font-bold",
          badge.cls,
        )}
      >
        {badge.icon}
        {badge.label}
      </span>
    </div>
  );
}

"use client";

import {
  Calendar,
  ChevronRight,
  Coins,
  Megaphone,
  UserCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ClubCrestIcon } from "@/components/arena/club-crest-icon";
import type { DashboardEvent } from "@/hooks/use-dashboard";
import {
  formatCurrencyCompact,
  formatWeekEventDayTime,
  type PaymentsPulseMetrics,
  type SquadPulseMetrics,
} from "../_utils/dashboard-panorama";

export interface DashboardClubContext {
  id: number;
  name: string;
  teamsCount: number;
  seasonName?: string | null;
}

export interface DashboardNoticeItem {
  id: number;
  message: string;
  createdAt?: Date | string | null;
}

export interface DashboardActivityItem {
  id: string;
  kind: "attendance" | "payment" | "squad" | "notification";
  text: string;
  meta?: string;
  href: string;
}

interface DashboardPanoramaBentoProps {
  squadPulse: SquadPulseMetrics;
  paymentsPulse: PaymentsPulseMetrics;
  canManagePayments: boolean;
  club: DashboardClubContext | null;
  secondaryEvents: DashboardEvent[];
}

export function DashboardPanoramaBento({
  squadPulse,
  paymentsPulse,
  canManagePayments,
  club,
  secondaryEvents,
}: DashboardPanoramaBentoProps) {
  const locale = useLocale();
  const t = useTranslations("arenaDashboard");

  const sectorSum = Math.max(
    1,
    squadPulse.sectors.gk +
      squadPulse.sectors.def +
      squadPulse.sectors.mid +
      squadPulse.sectors.fwd,
  );
  const gkPct = (squadPulse.sectors.gk / sectorSum) * 100;
  const defPct = (squadPulse.sectors.def / sectorSum) * 100;
  const midPct = (squadPulse.sectors.mid / sectorSum) * 100;
  const fwdPct = (squadPulse.sectors.fwd / sectorSum) * 100;

  return (
    <section
      aria-label={t("panorama.gridLabel")}
      className="grid grid-cols-2 gap-2.5"
    >
      {/* 1. PLANTEL */}
      <Link
        href="/arena/squads"
        className="press flex min-h-[112px] flex-col justify-between rounded-2xl border border-arena-border bg-arena-surface p-3 shadow-2xs transition-colors hover:border-arena-primary/40"
      >
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-arena-text-muted">
            {t("panorama.squad.title")}
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="jb-font-esports text-[26px] font-extrabold leading-none text-arena-text">
              {squadPulse.total}
            </span>
            <span className="text-xs font-medium text-arena-text-sec">
              {t("panorama.squad.active")}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] font-medium leading-tight tracking-tight text-arena-text-sec">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span
                className="size-1.5 shrink-0 rounded-full bg-arena-primary"
                aria-hidden="true"
              />
              {t("panorama.squad.verified", { count: squadPulse.verified })}
            </span>
            {squadPulse.unverified > 0 && (
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <span
                  className="size-1.5 shrink-0 rounded-full bg-amber-500"
                  aria-hidden="true"
                />
                {t("panorama.squad.unverified", {
                  count: squadPulse.unverified,
                })}
              </span>
            )}
          </div>
        </div>

        <div className="mt-2 space-y-1">
          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-arena-surface-el">
            {gkPct > 0 && (
              <span
                className="h-full bg-[#16A34A]"
                style={{ width: `${gkPct}%` }}
              />
            )}
            {defPct > 0 && (
              <span
                className="h-full bg-[#2563EB]"
                style={{ width: `${defPct}%` }}
              />
            )}
            {midPct > 0 && (
              <span
                className="h-full bg-[#F59E0B]"
                style={{ width: `${midPct}%` }}
              />
            )}
            {fwdPct > 0 && (
              <span
                className="h-full bg-[#EF4444]"
                style={{ width: `${fwdPct}%` }}
              />
            )}
          </div>
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-arena-text-muted">
            <span>{t("panorama.squad.sectors.gk")}</span>
            <span>{t("panorama.squad.sectors.def")}</span>
            <span>{t("panorama.squad.sectors.mid")}</span>
            <span>{t("panorama.squad.sectors.fwd")}</span>
          </div>
        </div>
      </Link>

      {/* 2. COBRANÇAS */}
      <Link
        href="/arena/payments"
        className="press flex min-h-[112px] flex-col justify-between rounded-2xl border border-arena-border bg-arena-surface p-3 shadow-2xs transition-colors hover:border-arena-primary/40"
      >
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-arena-text-muted">
            {t("panorama.payments.title")}
          </span>
          {canManagePayments ? (
            <>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
                <span className="jb-font-esports text-[26px] font-extrabold leading-none text-arena-text">
                  {formatCurrencyCompact(paymentsPulse.receivedAmount, locale)}
                </span>
                <span className="text-xs font-medium text-arena-text-sec">
                  {t("panorama.payments.received")}
                </span>
              </div>
              <p className="mt-1 text-[11px] font-medium text-arena-text-sec">
                {t("panorama.payments.pending", {
                  amount: formatCurrencyCompact(
                    paymentsPulse.pendingAmount,
                    locale,
                  ),
                })}
              </p>
            </>
          ) : (
            <p className="mt-1.5 text-xs font-semibold text-arena-text-sec">
              {t("panorama.payments.memberSub")}
            </p>
          )}
        </div>

        <div className="mt-2">
          {canManagePayments && paymentsPulse.awaitingValidationCount > 0 ? (
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              {t("panorama.payments.awaitingValidation", {
                count: paymentsPulse.awaitingValidationCount,
              })}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-arena-primary/12 px-2 py-0.5 text-[10px] font-bold text-arena-primary">
              {canManagePayments
                ? t("panorama.payments.upToDate")
                : t("panorama.payments.viewOwn")}
            </span>
          )}
        </div>
      </Link>

      {/* 3. CLUBE */}
      <Link
        href="/arena/club"
        className="press flex min-h-[112px] flex-col justify-between rounded-2xl border border-arena-border bg-arena-surface p-3 shadow-2xs transition-colors hover:border-arena-primary/40"
      >
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-arena-text-muted">
            {t("panorama.club.title")}
          </span>

          <div className="mt-1.5 flex items-center justify-between gap-1">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-arena-primary/25 bg-arena-primary/10 text-arena-primary">
                <ClubCrestIcon size={16} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="line-clamp-2 text-[12px] font-bold leading-tight text-arena-text">
                  {club ? club.name : t("panorama.club.independentTitle")}
                </p>
                <p className="mt-0.5 truncate text-[10px] font-medium text-arena-text-muted">
                  {club
                    ? club.seasonName || t("panorama.club.activeSeason")
                    : t("panorama.club.independentSub")}
                </p>
              </div>
            </div>
            <ChevronRight
              size={13}
              strokeWidth={2.2}
              className="shrink-0 text-arena-text-muted"
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="mt-2">
          <span className="inline-flex max-w-full items-center truncate rounded-full bg-arena-surface-el px-2 py-0.5 text-[10px] font-semibold text-arena-text-sec">
            {club
              ? t("panorama.club.teamsCount", { count: club.teamsCount })
              : t("panorama.club.setupCta")}
          </span>
        </div>
      </Link>

      {/* 4. AGENDA DA SEMANA */}
      <Link
        href="/arena/events"
        className="press flex min-h-[112px] flex-col justify-between rounded-2xl border border-arena-border bg-arena-surface p-3 shadow-2xs transition-colors hover:border-arena-primary/40"
      >
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-arena-text-muted">
            {t("panorama.week.title")}
          </span>

          {secondaryEvents.length > 0 ? (
            <ul className="mt-1.5 space-y-1">
              {secondaryEvents.slice(0, 2).map(ev => (
                <li
                  key={ev.id}
                  className="flex items-center gap-1 text-[11px] leading-tight text-arena-text"
                >
                  <Calendar
                    size={11}
                    strokeWidth={2}
                    className="shrink-0 text-arena-text-muted"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    <strong className="font-bold">
                      {formatWeekEventDayTime(ev.startsAt, locale)}
                    </strong>{" "}
                    <span className="text-arena-text-sec">· {ev.title}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[11px] leading-snug text-arena-text-muted">
              {t("panorama.week.empty")}
            </p>
          )}
        </div>

        <div className="mt-2 flex items-center gap-0.5 text-[11px] font-bold text-arena-primary">
          <span>{t("panorama.week.viewAll")}</span>
          <ChevronRight size={12} strokeWidth={2.4} aria-hidden="true" />
        </div>
      </Link>
    </section>
  );
}

interface DashboardNoticesActivityCardProps {
  latestNotice: DashboardNoticeItem | null;
  activeEventId: number | null;
  activities: DashboardActivityItem[];
}

export function DashboardNoticesActivityCard({
  latestNotice,
  activeEventId,
  activities,
}: DashboardNoticesActivityCardProps) {
  const t = useTranslations("arenaDashboard");

  return (
    <section
      aria-label={t("panorama.notices.title")}
      className="rounded-2xl border border-arena-border bg-arena-surface p-3.5 shadow-2xs"
    >
      <h2 className="text-[10px] font-extrabold uppercase tracking-wider text-arena-text-muted">
        {t("panorama.notices.title")}
      </h2>

      {/* Top Pinned Notice Row */}
      <div className="mt-2 flex items-start gap-2">
        <Megaphone
          size={14}
          strokeWidth={2.1}
          className="mt-0.5 shrink-0 text-arena-text"
          aria-hidden="true"
        />
        {latestNotice ? (
          <Link
            href={
              activeEventId ? `/arena/events/${activeEventId}` : "/arena/events"
            }
            className="min-w-0 flex-1 text-[12.5px] font-semibold leading-snug text-arena-text hover:text-arena-primary"
          >
            {latestNotice.message}
          </Link>
        ) : (
          <p className="min-w-0 flex-1 text-xs font-medium leading-snug text-arena-text-sec">
            {t("panorama.notices.emptyNotice")}
          </p>
        )}
      </div>

      {/* Recent Activity / Actionable Items */}
      {activities.length > 0 && (
        <>
          <div className="my-2 border-t border-arena-border/60" />
          <ul className="space-y-1.5">
            {activities.slice(0, 2).map(item => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="flex items-center justify-between gap-2 text-xs text-arena-text-sec transition-colors hover:text-arena-text"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-1.5 shrink-0 rounded-full bg-arena-text"
                      aria-hidden="true"
                    />
                    {item.kind === "payment" ? (
                      <Coins
                        size={12}
                        strokeWidth={1.9}
                        className="shrink-0 text-arena-text-muted"
                        aria-hidden="true"
                      />
                    ) : item.kind === "squad" ? (
                      <UserCheck
                        size={12}
                        strokeWidth={1.9}
                        className="shrink-0 text-arena-text-muted"
                        aria-hidden="true"
                      />
                    ) : (
                      <Users
                        size={12}
                        strokeWidth={1.9}
                        className="shrink-0 text-arena-text-muted"
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate font-medium text-arena-text">
                      {item.text}
                    </span>
                  </span>
                  {item.meta && (
                    <span className="shrink-0 text-[11px] font-medium text-arena-text-muted">
                      {item.meta}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

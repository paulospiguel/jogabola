"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Crown,
  Megaphone,
  ShieldCheck,
  Trophy,
  UserPlus,
  Users,
  Users2,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import {
  getTeamStaff,
  type TeamStaffEntry,
} from "@/actions/team-staff.actions";
import { JbAvatar } from "@/components/arena/avatar";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import type { StaffPermission } from "@/lib/staff-permissions";
import { invalidateStaffChange, permissionLabelKey } from "@/lib/staff-ui";
import { cn } from "@/lib/utils";
import {
  computeStaffSummary,
  type StaffRow,
  staffQueryKey,
  toStaffRows,
} from "../_utils/staff-view";
import { StaffMemberSheet } from "./staff-member-sheet";

interface StaffListProps {
  teamId: number;
  viewerId: string;
  viewerIsOwner: boolean;
  initialStaff: TeamStaffEntry[];
}

function getPermissionIcon(permission: StaffPermission) {
  switch (permission) {
    case "events.manage":
      return Calendar;
    case "roster.manage":
      return Users;
    case "attendance.manage":
      return CheckCircle2;
    case "payments.manage":
      return Wallet;
    case "communication.manage":
      return Megaphone;
    case "match.manage":
      return Trophy;
  }
}

function getRoleBadgeClasses(title: StaffRow["title"]) {
  if (title === "finance" || title === "director" || title === "secretary") {
    return "bg-blue-100/90 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300";
  }
  return "bg-emerald-100/90 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300";
}

function getRoleAvatarCornerColor(title: StaffRow["title"]) {
  if (title === "finance" || title === "director" || title === "secretary") {
    return "bg-sky-500 text-white";
  }
  return "bg-emerald-600 text-white";
}

export function StaffList({
  teamId,
  viewerId,
  viewerIsOwner,
  initialStaff,
}: StaffListProps) {
  const t = useTranslations("teamStaff");
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: staffQueryKey(teamId),
    queryFn: async () => {
      const result = await getTeamStaff({ teamId });
      if (!result.success) throw new Error(result.error.code);
      return result.data;
    },
    initialData: initialStaff,
    staleTime: 30_000,
  });

  const rows = useMemo(
    () => toStaffRows(data, viewerIsOwner),
    [data, viewerIsOwner],
  );
  const summary = useMemo(() => computeStaffSummary(rows), [rows]);
  const ownerRow = rows.find(row => row.isOwner) ?? null;
  const staffRows = rows.filter(row => !row.isOwner);
  const selected = rows.find(row => row.userId === selectedId) ?? null;

  const refresh = () => invalidateStaffChange(queryClient, teamId);

  return (
    <motion.div
      className="jb-page"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
    >
      <div className="jb-page-inner mx-auto flex max-w-2xl flex-col space-y-4 pb-24 lg:max-w-6xl lg:space-y-5">
        {/* 1. Clean Header Row */}
        <header className="flex items-center justify-between gap-3 pt-1">
          <div className="min-w-0">
            <h1 className="jb-font-esports text-[26px] font-extrabold uppercase leading-none tracking-tight text-arena-text">
              {t("page.title")}
            </h1>
            <p className="mt-1 text-xs font-medium text-arena-text-sec">
              {t("page.subtitle")}
            </p>
          </div>

          {viewerIsOwner && (
            <Link
              href="/arena/squads"
              className="press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-arena-primary/60 bg-arena-surface px-3.5 text-xs font-bold text-arena-primary shadow-2xs transition-colors hover:bg-arena-primary/10"
            >
              <UserPlus size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>{t("page.fromSquad")}</span>
            </Link>
          )}
        </header>

        <div className="space-y-4 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-x-6 lg:gap-y-4 lg:space-y-0">
          {/* 2. Featured Midnight Hero (KPIs + Owner Row) */}
          <section
            aria-label={t("page.summaryLabel")}
            className="relative overflow-hidden rounded-2xl lg:sticky lg:top-6 lg:col-start-1 lg:row-start-1 border border-[#14256A] bg-[#04114A] p-4 text-white shadow-md"
          >
            {/* Subtle geometric pitch watermark */}
            <svg
              aria-hidden="true"
              viewBox="0 0 220 140"
              fill="none"
              className="pointer-events-none absolute -top-2 -right-3 h-36 w-52 text-white/[0.08]"
            >
              <g
                transform="rotate(-22 110 70)"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <rect x="20" y="14" width="170" height="104" rx="4" />
                <line x1="105" y1="14" x2="105" y2="118" />
                <circle cx="105" cy="66" r="22" />
                <circle cx="105" cy="66" r="2.5" fill="currentColor" />
              </g>
            </svg>

            <div className="relative z-10">
              {/* Top KPI summary bar */}
              <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 border-b border-white/15 pb-3 text-xs text-white/85">
                <span>
                  <strong className="font-bold text-white">
                    {summary.membersCount}
                  </strong>{" "}
                  {t("page.kpiMembers", { count: summary.membersCount })}
                </span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span>
                  <strong className="font-bold text-white">
                    {summary.rolesCount}
                  </strong>{" "}
                  {t("page.kpiRoles", { count: summary.rolesCount })}
                </span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span>
                  <strong className="font-bold text-white">
                    {summary.activePermissionsCount}
                  </strong>{" "}
                  {t("page.kpiPermissions", {
                    count: summary.activePermissionsCount,
                  })}
                </span>
              </div>

              {/* Owner identity row */}
              {ownerRow && (
                <div className="flex items-center gap-3 pt-3">
                  <div className="relative shrink-0">
                    <JbAvatar
                      id={ownerRow.userId}
                      image={ownerRow.image}
                      name={ownerRow.name}
                      size={44}
                      className="!border-white/80 !bg-[#04114A] !text-white"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full bg-[#F59E0B] text-[#04114A] ring-2 ring-[#04114A]"
                    >
                      <Crown size={9} strokeWidth={2.6} />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[15px] font-bold leading-tight text-white">
                        {ownerRow.name}
                        {ownerRow.userId === viewerId
                          ? ` ${t("list.you")}`
                          : ""}
                      </span>
                      <span className="inline-flex shrink-0 items-center rounded-md bg-[#F59E0B] px-2 py-0.5 text-2xs font-extrabold uppercase tracking-wider text-[#04114A]">
                        {t("owner")}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-white/75">
                      {t("page.ownerFullAccess")}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 3. Technical Staff Section */}
          <section
            aria-label={t("page.technicalStaff")}
            className="space-y-2.5 lg:col-start-2 lg:row-span-2 lg:row-start-1"
          >
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-arena-text-muted">
              {t("page.technicalStaff")} · {staffRows.length}
            </p>

            {staffRows.length > 0 ? (
              <ul className="grid gap-2.5 xl:grid-cols-2 xl:gap-3">
                {staffRows.map((row, index) => (
                  <motion.li
                    key={row.userId}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.16,
                      delay: index * 0.03,
                      ease: [0.4, 0, 0.2, 1],
                    }}
                  >
                    <StaffRowCard
                      isViewer={row.userId === viewerId}
                      onEdit={() => setSelectedId(row.userId)}
                      row={row}
                    />
                  </motion.li>
                ))}
              </ul>
            ) : (
              <ArenaEmptyState
                className="mt-1"
                icon={ShieldCheck}
                title={t("empty.title")}
                description={t("empty.sub")}
                action={
                  viewerIsOwner ? (
                    <Link
                      className="press btn-press inline-flex h-9 items-center gap-1.5 rounded-xl bg-arena-primary px-4 text-xs font-bold text-arena-on-primary hover:bg-arena-primary/90"
                      href="/arena/squads"
                    >
                      <Users2 size={14} strokeWidth={2.2} />
                      {t("empty.cta")}
                    </Link>
                  ) : undefined
                }
              />
            )}
          </section>

          {/* 4. Subtle Helper Footer Card */}
          {viewerIsOwner && staffRows.length > 0 && (
            <div className="flex items-center gap-2.5 rounded-xl border border-arena-border/70 bg-arena-surface-el/60 px-3.5 py-2.5 text-xs text-arena-text-sec lg:col-start-1 lg:row-start-2">
              <ShieldCheck
                size={16}
                strokeWidth={2}
                className="shrink-0 text-arena-text-sec"
                aria-hidden="true"
              />
              <p className="leading-snug">{t("page.editHint")}</p>
            </div>
          )}
        </div>
      </div>

      {selected?.editable && (
        <StaffMemberSheet
          key={selected.userId}
          member={selected}
          onClose={() => setSelectedId(null)}
          onChanged={refresh}
          teamId={teamId}
        />
      )}
    </motion.div>
  );
}

function StaffRowCard({
  row,
  isViewer,
  onEdit,
}: {
  row: StaffRow;
  isViewer: boolean;
  onEdit: () => void;
}) {
  const t = useTranslations("teamStaff");
  const titleLabel = t(`titles.${row.title}`);

  const inner = (
    <>
      <div className="relative shrink-0 self-start">
        <JbAvatar id={row.userId} image={row.image} name={row.name} size={42} />
        <span
          aria-hidden="true"
          className={cn(
            "absolute -right-0.5 -bottom-0.5 flex size-[16px] items-center justify-center rounded-full ring-2 ring-arena-surface",
            getRoleAvatarCornerColor(row.title),
          )}
        >
          {row.title === "finance" ? (
            <Wallet size={9} strokeWidth={2.5} />
          ) : (
            <ShieldCheck size={9} strokeWidth={2.5} />
          )}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-[14px] font-bold leading-tight text-arena-text">
            {row.name}
          </span>
          {isViewer && (
            <span className="shrink-0 text-[11px] font-semibold text-arena-text-muted">
              {t("list.you")}
            </span>
          )}
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-2xs font-extrabold uppercase tracking-wide",
              getRoleBadgeClasses(row.title),
            )}
          >
            {titleLabel}
          </span>
          {row.isAthlete && (
            <span className="inline-flex shrink-0 items-center rounded-md bg-arena-surface-el px-2 py-0.5 text-2xs font-semibold text-arena-text-sec">
              {t("list.athlete")}
            </span>
          )}
        </div>

        {row.permissions.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {row.permissions.map(permission => {
              const Icon = getPermissionIcon(permission);
              return (
                <span
                  key={permission}
                  className="inline-flex items-center gap-1 rounded-md border border-arena-border/70 bg-arena-surface-el/75 px-2 py-0.5 text-[11px] font-medium text-arena-text-sec"
                >
                  <Icon
                    size={11}
                    strokeWidth={2}
                    className="shrink-0 text-arena-text-muted"
                    aria-hidden="true"
                  />
                  <span>
                    {t(`permissionChips.${permissionLabelKey(permission)}`)}
                  </span>
                </span>
              );
            })}
          </div>
        ) : (
          <p className="mt-1.5 text-[11px] text-arena-text-muted">
            {t("list.noPermissions")}
          </p>
        )}
      </div>

      {row.editable && (
        <ChevronRight
          size={16}
          strokeWidth={2}
          className="shrink-0 text-arena-text-muted"
          aria-hidden="true"
        />
      )}
    </>
  );

  const cardClass = cn(
    "flex w-full items-center gap-3 rounded-2xl border border-arena-border bg-arena-surface p-3.5 text-left shadow-2xs transition-colors",
    row.editable && "press hover:border-arena-primary/45",
  );

  if (row.editable) {
    return (
      <button type="button" onClick={onEdit} className={cardClass}>
        {inner}
      </button>
    );
  }

  return <div className={cardClass}>{inner}</div>;
}

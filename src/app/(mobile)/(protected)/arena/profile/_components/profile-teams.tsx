"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Calendar, Shield, Shirt, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { setMyAthleteStatus } from "@/actions/team-staff.actions";
import { JbIcon } from "@/components/icons/jb/jb-icon";
import { Switch } from "@/components/ui/switch";
import { useTeams } from "@/hooks/use-teams";
import { useToast } from "@/hooks/use-toast-custom";
import { invalidateStaffChange, staffErrorKey } from "@/lib/staff-ui";
import { cn } from "@/lib/utils";

interface TeamEntry {
  id: number;
  name: string;
  slug: string;
  location: string | null;
  role: string;
  isAthlete: boolean;
  isOwnerOrStaff: boolean;
  /** Roster (Plantel) rows only. */
  memberCount: number;
}

interface ProfileTeamsProps {
  teams: TeamEntry[];
}

function teamTierClass(role: string): string {
  if (role === "owner") return "jb-tier-highlight";
  if (role !== "player") return "jb-tier-primary";
  return "jb-tier-info";
}

export function ProfileTeams({ teams }: ProfileTeamsProps) {
  const t = useTranslations("profilePage");
  const tSquad = useTranslations("arenaSquad");
  const tStaff = useTranslations("teamStaff");
  const router = useRouter();
  const { toast } = useToast();
  const { refetch, setActiveTeamId } = useTeams();
  const queryClient = useQueryClient();
  // Optimistic athlete status per team, rolled back on error.
  const [athleteOverrides, setAthleteOverrides] = useState<
    Record<number, boolean>
  >({});
  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(
    () => new Set(),
  );

  const setPending = (teamId: number, pending: boolean) =>
    setPendingIds(prev => {
      const next = new Set(prev);
      if (pending) next.add(teamId);
      else next.delete(teamId);
      return next;
    });

  const handleAthleteToggle = async (team: TeamEntry, isAthlete: boolean) => {
    const previous = athleteOverrides[team.id];
    setAthleteOverrides(prev => ({ ...prev, [team.id]: isAthlete }));
    setPending(team.id, true);
    let errorCode: string | undefined;
    let failed = false;
    try {
      const result = await setMyAthleteStatus({ teamId: team.id, isAthlete });
      if (result.success) {
        await Promise.all([
          refetch(),
          invalidateStaffChange(queryClient, team.id),
        ]);
      } else {
        failed = true;
        errorCode = result.error.code;
      }
    } catch {
      failed = true;
    } finally {
      setPending(team.id, false);
    }
    if (!failed) return;
    setAthleteOverrides(prev => {
      const next = { ...prev };
      if (previous === undefined) delete next[team.id];
      else next[team.id] = previous;
      return next;
    });
    toast.error(tStaff(staffErrorKey(errorCode)));
  };

  const openTeamRoute = (teamId: number, href: string) => {
    setActiveTeamId(teamId);
    router.push(href);
  };

  if (teams.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[16px] border border-arena-border bg-arena-surface/70 px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-xl border border-arena-border bg-arena-surface-el text-arena-text-muted">
          <JbIcon name="squad" size={24} />
        </span>
        <p className="text-sm font-semibold text-arena-text-muted">
          {t("dashboard.noTeams")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="jb-kicker">{t("dashboard.associatedTeams")}</span>
        <span className="rounded-lg border border-arena-border bg-arena-surface px-2.5 py-1 text-[11px] font-bold text-arena-text-sec">
          {t("dashboard.associatedTeamsCount", { count: teams.length })}
        </span>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {teams.map(team => {
          const isAthlete = athleteOverrides[team.id] ?? team.isAthlete;
          const memberCount =
            team.memberCount +
            (isAthlete === team.isAthlete ? 0 : isAthlete ? 1 : -1);
          const switchId = `athlete-toggle-${team.id}`;
          const isManager = team.role !== "player";

          return (
            <article
              key={team.id}
              className={cn(
                "jb-tier-card flex flex-col justify-between p-4",
                teamTierClass(team.role),
              )}
            >
              {/* Top status bar */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[10px] font-black uppercase tracking-wider",
                    team.role === "owner"
                      ? "border-arena-highlight/35 bg-arena-highlight/15 text-arena-highlight"
                      : isManager
                        ? "border-arena-primary/35 bg-arena-primary/15 text-arena-primary"
                        : "border-arena-info/35 bg-arena-info/15 text-arena-info",
                  )}
                >
                  {tSquad.has(`roles.${team.role}`)
                    ? tSquad(`roles.${team.role}`)
                    : team.role}
                </span>
              </div>

              {/* Center emblem + name */}
              <div className="my-4 flex flex-col items-center text-center">
                <div
                  className={cn(
                    "mb-3 flex size-14 items-center justify-center rounded-2xl border shadow-lg",
                    team.role === "owner"
                      ? "border-arena-highlight/40 bg-arena-highlight/12 text-arena-highlight"
                      : isManager
                        ? "border-arena-primary/40 bg-arena-primary/12 text-arena-primary"
                        : "border-arena-info/40 bg-arena-info/12 text-arena-info",
                  )}
                >
                  <Shield className="size-7" strokeWidth={1.8} />
                </div>
                <h3 className="jb-font-esports w-full truncate text-[17px] font-extrabold italic text-arena-text">
                  {team.name}
                </h3>
                <p className="mt-1 w-full truncate text-[12px] text-arena-text-muted">
                  {[
                    t("dashboard.playersCountLabel", { count: memberCount }),
                    team.location,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>

              {team.isOwnerOrStaff && (
                <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-arena-border/60 bg-arena-bg/55 px-3.5 py-3">
                  <label
                    className="flex min-w-0 flex-1 cursor-pointer flex-row items-center gap-2.5 text-[13px] font-semibold text-arena-text-sec"
                    htmlFor={switchId}
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-arena-border/70 bg-arena-surface-el text-arena-text-muted">
                      <Shirt size={14} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 truncate leading-snug">
                      {t("athleteToggle")}
                    </span>
                  </label>
                  <Switch
                    checked={isAthlete}
                    className="press shrink-0 data-[state=checked]:border-arena-primary data-[state=checked]:bg-arena-primary"
                    disabled={pendingIds.has(team.id)}
                    id={switchId}
                    onCheckedChange={checked =>
                      handleAthleteToggle(team, checked)
                    }
                  />
                </div>
              )}

              {/* Bottom CTA row */}
              <div className="mt-auto flex items-center gap-2 border-t border-arena-border/50 pt-3">
                <button
                  type="button"
                  onClick={() => openTeamRoute(team.id, "/arena/squads")}
                  className="press jb-font-esports inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-arena-primary px-3 text-[11px] font-extrabold uppercase tracking-wide text-arena-bg transition-colors hover:bg-arena-primary/90"
                >
                  <Users size={14} strokeWidth={2.4} />
                  {t("dashboard.openSquad")}
                </button>
                <button
                  type="button"
                  onClick={() => openTeamRoute(team.id, "/arena/events")}
                  aria-label={t("dashboard.events")}
                  title={t("dashboard.events")}
                  className="press flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-arena-border bg-arena-surface-el text-arena-text-sec transition-colors hover:border-arena-primary/40 hover:text-arena-primary"
                >
                  <Calendar size={15} strokeWidth={2} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

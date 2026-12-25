"use client";
import { useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  ChevronDown,
  Crown,
  Plus,
  Settings,
  Shield,
  Shirt,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { setMyAthleteStatus } from "@/actions/team-staff.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { TeamBadge } from "@/components/arena/team-badge";
import { Switch } from "@/components/ui/switch";
import { useTeams } from "@/hooks/use-teams";
import type { StaffTitle } from "@/lib/staff-permissions";
import { invalidateStaffChange, staffErrorKey } from "@/lib/staff-ui";

const CreateTeamSheet = dynamic(() =>
  import("@/components/arena/create-team-sheet").then(m => m.CreateTeamSheet),
);

export interface TeamEntry {
  id: number;
  name: string;
  logoUrl: string | null;
  role: string;
  staffTitle: StaffTitle | null;
  isAthlete: boolean;
  isOwnerOrStaff: boolean;
  memberCount: number;
}
interface Props {
  teams: TeamEntry[];
  expandedId: number | null;
  onExpand: (value: number | null) => void;
}

export function ProfileTeams({ teams, expandedId, onExpand }: Props) {
  const t = useTranslations("profileV5");
  const nav = useTranslations("arenaNav");
  const common = useTranslations("common");
  const staff = useTranslations("teamStaff");
  const {
    refetch,
    selectTeamForNavigation,
    canCreateTeam,
    isPlanLoading,
    planError,
    refetchPlan,
    checkingPlan,
  } = useTeams();
  const cache = useQueryClient();
  const router = useRouter();
  const [create, setCreate] = useState(false);
  const [failed, setFailed] = useState<{
    team: TeamEntry;
    join: boolean;
    code?: string;
  } | null>(null);
  const [routeError, setRouteError] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  async function change(team: TeamEntry, join: boolean) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      const result = await setMyAthleteStatus({
        teamId: team.id,
        isAthlete: join,
      });
      if (!result.success) {
        setFailed({ team, join, code: result.error.code });
        return;
      }
      setFailed(null);
      router.refresh();
      await Promise.allSettled([
        refetch(),
        invalidateStaffChange(cache, team.id),
      ]);
    } catch {
      setFailed({ team, join });
    } finally {
      setPending(false);
      busy.current = false;
    }
  }
  async function go(id: number, path: string) {
    if (busy.current) return;
    busy.current = true;
    setRouteError(false);
    setPending(true);
    try {
      if (await selectTeamForNavigation(id)) router.push(path);
      else setRouteError(true);
    } catch {
      setRouteError(true);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  const createTeamSheet = create && (
    <CreateTeamSheet onClose={() => setCreate(false)} />
  );
  if (!teams.length)
    return (
      <>
        {createTeamSheet}
        <section className="pf-empty">
          <Shirt size={38} aria-hidden="true" />
          <h2>{t("noTeams")}</h2>
          <p>{t("invitation")}</p>
          {planError ? (
            <>
              <p role="alert">{t("planError")}</p>
              <button
                className="press pf-button"
                type="button"
                disabled={checkingPlan}
                onClick={() => void refetchPlan()}
              >
                {common("retry")}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="press pf-button"
              disabled={isPlanLoading}
              onClick={() =>
                canCreateTeam ? setCreate(true) : router.push("/pricing")
              }
            >
              <Plus size={19} />
              {nav(
                isPlanLoading || canCreateTeam
                  ? "teamSwitcher.createTeam"
                  : "teamSwitcher.upgradePlan",
              )}
            </button>
          )}
        </section>
      </>
    );
  return (
    <>
      {createTeamSheet}
      <section className="pf-teams">
        <h2 className="pf-band">
          {t("teams")} <span>{teams.length}</span>
        </h2>
        {teams.map(team => {
          const owner = team.role === "owner";
          const title = team.staffTitle
            ? t("staffStatus", { title: staff(`titles.${team.staffTitle}`) })
            : null;
          const role = owner
            ? t(team.isAthlete ? "ownerPlayer" : "owner")
            : title
              ? team.isAthlete
                ? t("staffPlayer", { role: title })
                : title
              : t("athlete");
          const expanded = expandedId === team.id;
          return (
            <div key={team.id} className="pf-team" data-expanded={expanded}>
              <button
                type="button"
                aria-expanded={expanded}
                className="press pf-row"
                onClick={() => {
                  setRouteError(false);
                  onExpand(expanded ? null : team.id);
                }}
              >
                <TeamBadge
                  teamId={team.id}
                  name={team.name}
                  logoUrl={team.logoUrl}
                />
                <span>
                  <b>
                    {team.name}{" "}
                    {owner && (
                      <Crown
                        size={16}
                        aria-hidden="true"
                        className="inline text-arena-warning"
                      />
                    )}
                  </b>
                  <small>
                    {role} · {t("roster", { count: team.memberCount })}
                  </small>
                </span>
                <ChevronDown size={18} aria-hidden="true" />
              </button>
              {expanded && (
                <div className="pf-detail">
                  {team.isOwnerOrStaff && (
                    <>
                      <div className="pf-toggle">
                        <b>{t("play")}</b>
                        <Switch
                          className="press"
                          aria-label={t("play")}
                          checked={team.isAthlete}
                          disabled={pending}
                          onCheckedChange={v => change(team, v)}
                        />
                      </div>
                      <p>
                        {t(owner && team.isAthlete ? "playOwner" : "playStaff")}
                      </p>
                    </>
                  )}
                  <div className="pf-links">
                    <button
                      type="button"
                      disabled={pending}
                      className="press pf-button"
                      onClick={() => go(team.id, "/arena/squads")}
                    >
                      <Shirt size={17} />
                      {nav("squads")}
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      className="press pf-soft"
                      onClick={() => go(team.id, "/arena/events")}
                    >
                      <Calendar size={17} />
                      {nav("events")}
                    </button>
                    {team.isOwnerOrStaff && (
                      <>
                        <button
                          type="button"
                          disabled={pending}
                          className="press pf-soft"
                          onClick={() => go(team.id, "/arena/staff")}
                        >
                          <Shield size={17} />
                          {nav("staff")}
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          className="press pf-soft"
                          onClick={() =>
                            go(team.id, `/arena/team?teamId=${team.id}`)
                          }
                        >
                          <Settings size={17} />
                          {t("team")}
                        </button>
                      </>
                    )}
                  </div>
                  {routeError && <p role="alert">{t("teamError")}</p>}
                </div>
              )}
            </div>
          );
        })}
        {expandedId != null && <p className="pf-note">{t("scope")}</p>}
        {failed && (
          <BottomSheet
            title={t(failed.join ? "joinError" : "leaveError")}
            onClose={() => setFailed(null)}
          >
            <div className="pf-stack">
              <p role="alert">
                {failed.code
                  ? staff(staffErrorKey(failed.code))
                  : t("connection")}
              </p>
              {!failed.code && (
                <button
                  type="button"
                  className="press pf-button"
                  disabled={pending}
                  onClick={() => change(failed.team, failed.join)}
                >
                  {common("retry")}
                </button>
              )}
              <button
                type="button"
                className="press pf-soft"
                disabled={pending}
                onClick={() => setFailed(null)}
              >
                {t("returnTeam")}
              </button>
            </div>
          </BottomSheet>
        )}
      </section>
    </>
  );
}

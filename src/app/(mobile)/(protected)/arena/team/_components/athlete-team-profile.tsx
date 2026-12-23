"use client";

import { useQueryClient } from "@tanstack/react-query";
import { LogOut, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { setMyAthleteStatus } from "@/actions/team-staff.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import {
  SCREEN_HEADER_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";
import { TeamBadge } from "@/components/arena/team-badge";
import type { TeamLifecycleStatusDto } from "@/db/queries/team-lifecycle";
import { invalidateRosterQueries } from "@/lib/staff-ui";

interface AthleteTeamProfileProps {
  accountId: string;
  team: Pick<
    TeamLifecycleStatusDto["team"],
    "id" | "name" | "logoUrl" | "location" | "homeGround" | "description"
  >;
}

export function AthleteTeamProfile({
  accountId,
  team,
}: AthleteTeamProfileProps) {
  const t = useTranslations("athleteTeam");
  const common = useTranslations("common");
  const cache = useQueryClient();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function leave() {
    if (pending) return;
    setPending(true);
    setFailed(false);
    try {
      const result = await setMyAthleteStatus({
        teamId: team.id,
        isAthlete: false,
        expectedAccountId: accountId,
      });
      if (!result.success) {
        setFailed(true);
        return;
      }
      cache.setQueryData<{ id: number }[]>(["dashboard", "teams"], current =>
        current?.filter(item => item.id !== team.id),
      );
      void cache.invalidateQueries({ queryKey: ["dashboard"] });
      void invalidateRosterQueries(cache);
      router.replace("/arena");
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="jb-page">
      <div className="jb-page-inner mx-auto max-w-2xl space-y-4 pb-20">
        <ScreenHeader
          title={t("title")}
          back={{ href: "/arena", label: common("back") }}
        />
        <section className="space-y-4 rounded-arena-card border border-arena-border bg-arena-surface p-4">
          <div className="flex items-center gap-3">
            <TeamBadge
              teamId={team.id}
              name={team.name}
              logoUrl={team.logoUrl}
              size="lg"
            />
            <div className="min-w-0">
              <h2 className="wrap-anywhere text-arena-section font-extrabold text-arena-text">
                {team.name}
              </h2>
              {(team.homeGround || team.location) && (
                <p className="mt-1 flex items-start gap-1 wrap-anywhere text-arena-body text-arena-text-sec">
                  <MapPin className="size-4 shrink-0" aria-hidden />
                  {[
                    ...new Set(
                      [team.homeGround, team.location].filter(Boolean),
                    ),
                  ].join(" · ")}
                </p>
              )}
            </div>
          </div>
          {team.description && (
            <p className="wrap-anywhere text-arena-body text-arena-text-sec">
              {team.description}
            </p>
          )}
        </section>
        <button
          type="button"
          className={SCREEN_HEADER_ACTION}
          onClick={() => setLeaving(true)}
        >
          <LogOut size={18} aria-hidden />
          {t("leave")}
        </button>
      </div>
      {leaving && (
        <BottomSheet
          title={t("leave")}
          onClose={() => !pending && setLeaving(false)}
        >
          <div className="space-y-4">
            <p className="text-arena-body text-arena-text-sec">
              {t("leaveDescription", { team: team.name })}
            </p>
            {failed && (
              <p role="alert" className="text-arena-body text-arena-danger">
                {t("leaveError")}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={SCREEN_HEADER_ACTION}
                disabled={pending}
                onClick={() => setLeaving(false)}
              >
                {common("cancel")}
              </button>
              <button
                type="button"
                disabled={pending}
                aria-busy={pending}
                className="press min-h-11 rounded-arena-control bg-arena-danger px-3 text-arena-body font-bold text-white disabled:opacity-60"
                onClick={leave}
              >
                {t(pending ? "leaving" : "leave")}
              </button>
            </div>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

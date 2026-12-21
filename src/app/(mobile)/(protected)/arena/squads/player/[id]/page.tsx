"use client";

import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/page-loader";
import { useAthleteProfile } from "@/hooks/use-athlete-profile";
import { useTeams } from "@/hooks/use-teams";
import useUser from "@/hooks/use-user";
import { athleteSlug } from "@/lib/athlete-slug";
import { canRemoveFromRoster, getStaffAction } from "@/lib/staff-ui";
import { AthleteProfileView } from "./_components/athlete-profile-view";

export default function AthleteProfilePage() {
  const { id } = useParams();
  const router = useRouter();
  const t = useTranslations();
  const { activeTeamId, myTeams } = useTeams();
  const { user } = useUser();
  const {
    profile: athlete,
    history,
    isLoading,
  } = useAthleteProfile(id as string);

  const tr = (key: string) => t(`arenaAthleteProfile.${key}`);

  // Old links (raw id) and renamed athletes land on the canonical slug.
  const canonicalSlug = athlete ? athleteSlug(athlete.name, athlete.id) : null;
  useEffect(() => {
    if (canonicalSlug && canonicalSlug !== id) {
      router.replace(
        `/arena/squads/player/${canonicalSlug}${window.location.hash}`,
      );
    }
  }, [canonicalSlug, id, router]);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <PageLoader label={tr("loading")} />
      </div>
    );
  }

  if (!athlete) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-6">
        <span className="text-base font-bold text-arena-text">
          {tr("notFound")}
        </span>
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="text-arena-text-sec"
        >
          {tr("actions.back")}
        </Button>
      </div>
    );
  }

  const activeTeam = myTeams.find(team => team.id === activeTeamId);
  const isOwner = activeTeam?.isOwner ?? false;
  const staffTitle = athlete.staffTitle ?? null;
  const staffAction = getStaffAction(isOwner, {
    isRegistered: Boolean(athlete.isVerified),
    isTeamOwner: athlete.isTeamOwner,
    staffTitle,
  });
  const showRemove = canRemoveFromRoster(activeTeam, {
    isTeamOwner: athlete.isTeamOwner,
    staffTitle,
  });

  return (
    <AthleteProfileView
      athlete={athlete}
      team={activeTeam}
      history={history ?? []}
      isSelf={user?.id === athlete.id}
      activeTeamId={activeTeamId ?? null}
      staffAction={staffAction}
      showRemove={showRemove}
      onRemoved={() => router.push("/arena/squads")}
    />
  );
}

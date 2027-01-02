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
import { AthleteProfileView } from "./_components/athlete-profile-view";

export default function AthleteProfilePage() {
  const { id } = useParams();
  const router = useRouter();
  const t = useTranslations();
  const {
    activeTeamId,
    activeTeam,
    isLoading: loadingTeams,
    myTeams,
  } = useTeams();
  const { user } = useUser();
  const {
    profile: athlete,
    history,
    isLoading,
    failed,
    retry,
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

  if (isLoading || loadingTeams || (!activeTeamId && myTeams.length)) {
    return (
      <div className="flex h-full items-center justify-center">
        <PageLoader label={tr("loading")} />
      </div>
    );
  }

  if (failed)
    return (
      <div className="squad-page">
        <p role="alert">{t("plantel.loadError")}</p>
        <button className="press sq-link" type="button" onClick={retry}>
          {t("arenaSquad.actions.retry")}
        </button>
      </div>
    );
  if (!athlete || !activeTeam) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-6">
        <span className="text-arena-section font-bold text-arena-text">
          {tr("notFound")}
        </span>
        <Button
          variant="ghost"
          onClick={() => router.push("/arena/squads")}
          className="text-arena-text-sec"
        >
          {tr("actions.back")}
        </Button>
      </div>
    );
  }

  return (
    <AthleteProfileView
      key={`${activeTeam.id}-${athlete.id}`}
      athlete={athlete}
      team={activeTeam}
      history={history ?? []}
      isSelf={user?.id === athlete.id}
      onRemoved={() => router.push("/arena/squads")}
    />
  );
}

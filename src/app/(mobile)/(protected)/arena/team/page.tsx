import { Shield } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  getTeamLifecycleStatus,
  listMyArchivedTeams,
} from "@/actions/team-lifecycle.actions";
import { getTeamStaff } from "@/actions/team-staff.actions";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { LockedTeamProvider } from "@/components/arena/locked-team-context";
import { db } from "@/db/client";
import { loadTeamCategoriesAndDiscovery } from "@/db/queries/team-settings";
import { getAuthUser } from "@/lib/action-helpers";
import { listMyTeamSummaries } from "@/lib/team-summaries";
import { loadOwnerTransferData } from "@/lib/team-transfer-candidates";
import { TeamProfileView } from "./_components/team-profile-view";

export default async function ArenaTeamProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ teamId?: string }>;
}) {
  const user = await getAuthUser();
  if (!user) notFound();

  const resolvedParams = await searchParams;
  const requestedId = resolvedParams.teamId
    ? Number(resolvedParams.teamId)
    : null;

  const [activeTeams, archivedRes] = await Promise.all([
    listMyTeamSummaries(user.id),
    listMyArchivedTeams({}),
  ]);
  const archivedTeams = archivedRes.success ? archivedRes.data : [];

  const targetTeamId =
    (requestedId && Number.isInteger(requestedId) && requestedId > 0
      ? requestedId
      : null) ??
    user.teamId ??
    activeTeams[0]?.id ??
    archivedTeams[0]?.id ??
    null;

  if (!targetTeamId) {
    const t = await getTranslations("teamProfile.empty");
    return (
      <div className="jb-page">
        <div className="jb-page-inner mx-auto max-w-md pt-10">
          <ArenaEmptyState
            icon={Shield}
            title={t("title")}
            description={t("description")}
            action={
              <Link
                href="/arena"
                className="btn-press inline-flex h-11 items-center gap-2 rounded-xl bg-arena-primary px-5 text-sm font-bold text-arena-bg md:h-9"
              >
                {t("cta")}
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const [statusResult, teamExtras] = await Promise.all([
    getTeamLifecycleStatus({ teamId: targetTeamId }),
    loadTeamCategoriesAndDiscovery(db, targetTeamId),
  ]);
  if (!statusResult.success) notFound();

  const status = statusResult.data;
  let transferData = null;

  if (status.isOwner && status.team.archivedAt === null) {
    const staffResult = await getTeamStaff({ teamId: targetTeamId });
    const staffMembers = staffResult.success
      ? staffResult.data.map(({ userId, name, image }) => ({
          userId,
          name,
          image,
        }))
      : [];
    transferData = await loadOwnerTransferData(
      targetTeamId,
      user.id,
      staffMembers,
    );
  }

  const view = (
    <TeamProfileView
      key={status.team.id}
      accountId={user.id}
      archivedTeams={archivedTeams}
      initialCategories={teamExtras.categories}
      initialDiscovery={teamExtras.discovery}
      initialSelectedCategoryIds={teamExtras.selectedCategoryIds}
      initialStatus={status}
      transfer={transferData}
    />
  );
  return requestedId === status.team.id || status.team.archivedAt ? (
    <LockedTeamProvider teamId={status.team.id} teamName={status.team.name}>
      {view}
    </LockedTeamProvider>
  ) : (
    view
  );
}

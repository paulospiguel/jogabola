"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ArrowLeftRight, Check, Users, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import {
  acceptClubOwnershipTransferById,
  declineClubOwnershipTransferById,
  listMyIncomingClubTransfers,
} from "@/actions/club-transfer.actions";
import { listMyClubs } from "@/actions/clubs.actions";
import { ClubCrestIcon } from "@/components/arena/club-crest-icon";
import { CreateTeamSheet } from "@/components/arena/create-team-sheet";
import { Cta } from "@/components/arena/cta";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { ScreenHeader } from "@/components/arena/screen-header";
import { Loader } from "@/components/ui/loader";
import { useTeams } from "@/hooks/use-teams";
import { useToast } from "@/hooks/use-toast-custom";
import { formatArenaDate } from "@/lib/arena-date";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import {
  clubCalendarKeys,
  useAttachableTeams,
} from "../_hooks/use-club-calendar";
import { clubErrorCode, unwrapClubResult } from "../_utils/club-action-error";
import { decideClubEntry } from "../_utils/club-entry";
import {
  CLUB_LINK_BUTTON_CLASS,
  ClubQueryProblem,
  ClubSkeletonRows,
} from "./club-ui";
import { CreateClubSheet } from "./create-club-sheet";
import { MyClubLinks } from "./join-club-options";

/**
 * "Clube" entry point. Opens the club of the active team, offers the team
 * owner to create one, or explains why there is no club to show.
 */
export function ClubEntry() {
  const t = useTranslations("arenaClubCalendar.entry");
  const choose = useSearchParams().get("choose") === "1";
  const state = useTranslations("arenaClubCalendar.states");
  const start = useTranslations("managementStart");
  const tLifecycle = useTranslations("clubLifecycle");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: sessionData, isPending: isSessionPending } = useSession();
  const {
    activeTeam,
    activeTeamId,
    myTeams,
    isLoading: teamsLoading,
    teamsError,
    refetch,
    canCreateTeam,
    isPlanLoading,
    planError,
    refetchPlan,
  } = useTeams();
  const clubsQuery = useQuery({
    queryKey: [...clubCalendarKeys.myClubs(), "with-archived"],
    queryFn: async () =>
      unwrapClubResult(await listMyClubs({ includeArchived: true })),
    staleTime: 60_000,
  });
  const activeClubs =
    clubsQuery.data?.filter(club => club.archivedAt === null) ?? [];
  const archivedClubs =
    clubsQuery.data?.filter(club => club.archivedAt !== null) ?? [];
  const incomingTransfersQuery = useQuery({
    queryKey: ["club-lifecycle", "incoming-transfers"],
    queryFn: async () => {
      const res = await listMyIncomingClubTransfers();
      return unwrapClubResult(res);
    },
    staleTime: 30_000,
  });
  const [creating, setCreating] = useState(false);
  const [newTeam, setNewTeam] = useState(false);
  const accountId = sessionData?.user?.id;
  const [isResponding, startResponding] = useTransition();
  const [respondingTo, setRespondingTo] = useState<string>();
  const isBusy = (key: string) => isResponding && respondingTo === key;

  const waitingForTeam =
    teamsLoading || (myTeams.length > 0 && activeTeamId === null);
  const isLoading = clubsQuery.isLoading || waitingForTeam || isSessionPending;

  const decision =
    isLoading || teamsError || clubsQuery.error || !clubsQuery.data
      ? null
      : decideClubEntry({
          clubs: activeClubs,
          archivedClubs,
          activeTeam: activeTeam
            ? {
                id: activeTeam.id,
                name: activeTeam.name,
                ownerId: activeTeam.ownerId,
                clubId: activeTeam.clubId,
              }
            : null,
          userId: sessionData?.user?.id ?? null,
        });

  const canCreate = decision?.kind === "create" && !!accountId;
  const attachableQuery = useAttachableTeams(canCreate);
  const eligible =
    decision?.kind === "create" &&
    attachableQuery.data?.some(team => team.id === decision.teamId);
  const targetClubId =
    !choose && decision?.kind === "club" ? decision.clubId : null;
  useEffect(() => {
    if (targetClubId) router.replace(`/arena/club/${targetClubId}`);
  }, [targetClubId, router]);

  let body: React.ReactNode;
  const listOnly =
    decision?.kind === "club" ||
    (decision?.kind === "none" &&
      decision.reason === "noTeam" &&
      activeClubs.length > 0);
  const failedQuery = clubsQuery.error
    ? clubsQuery
    : canCreate && attachableQuery.error
      ? attachableQuery
      : null;
  if (
    teamsError ||
    (!isSessionPending && !accountId) ||
    (canCreate && attachableQuery.isSuccess && !eligible)
  ) {
    body = (
      <ClubQueryProblem
        code={null}
        onRetry={() => {
          if (!accountId) window.location.reload();
          else {
            void refetch();
            void clubsQuery.refetch();
            void attachableQuery.refetch();
          }
        }}
        isRetrying={clubsQuery.isFetching || attachableQuery.isFetching}
      />
    );
  } else if (failedQuery) {
    body = (
      <ClubQueryProblem
        code={clubErrorCode(failedQuery.error)}
        onRetry={() => void failedQuery.refetch()}
        isRetrying={failedQuery.isFetching}
      />
    );
  } else if (
    !decision ||
    targetClubId ||
    (canCreate && attachableQuery.isLoading)
  ) {
    body = <ClubSkeletonRows rows={3} />;
  } else if (listOnly) {
    body = null;
  } else if (decision.kind === "create") {
    body = (
      <ArenaEmptyState
        icon={ClubCrestIcon}
        title={
          decision.joinableClubs.length
            ? t("joinTitle", { team: decision.teamName })
            : t("createTitle")
        }
        description={
          decision.joinableClubs.length
            ? t("joinDescription")
            : t("createDescription", { team: decision.teamName })
        }
        className="py-10"
        action={
          <div className="flex flex-col items-center gap-4">
            <Cta
              size="md"
              className="btn-press min-h-11 h-auto max-w-full whitespace-normal text-balance py-3"
              onClick={() => setCreating(true)}
            >
              {decision.joinableClubs.length
                ? start("linkOrCreate")
                : t("createCta")}
            </Cta>
            {!choose && <MyClubLinks clubs={decision.myClubs} />}
          </div>
        }
      />
    );
  } else {
    body = (
      <ArenaEmptyState
        icon={Users}
        title={t(`${decision.reason}Title`)}
        description={t(`${decision.reason}Description`)}
        className="py-10"
        action={
          <div className="flex flex-col items-center gap-4">
            {decision.reason === "noTeam" &&
              !isPlanLoading &&
              (planError ? (
                <button
                  className="press min-h-11 font-bold"
                  type="button"
                  onClick={() => void refetchPlan()}
                >
                  {start("loadError")} {state("retry")}
                </button>
              ) : canCreateTeam ? (
                <Cta
                  size="md"
                  className="btn-press min-h-11"
                  onClick={() => setNewTeam(true)}
                >
                  {start("first")}
                </Cta>
              ) : (
                <p>{start("limit")}</p>
              ))}
            <Link
              href="/arena"
              className={cn(
                CLUB_LINK_BUTTON_CLASS,
                "min-h-11 rounded-arena-control border border-arena-border bg-arena-surface px-4 text-arena-meta text-arena-text-sec hover:bg-arena-surface-el",
              )}
            >
              {t("backToDashboard")}
            </Link>
            {!choose && <MyClubLinks clubs={activeClubs} />}
          </div>
        }
      />
    );
  }

  return (
    <div className="jb-page">
      <div className="jb-page-inner mx-auto max-w-xl">
        <ScreenHeader
          className="mb-4"
          title={t("title")}
          eyebrow={activeTeam?.name}
        />
        <div aria-live="polite">
          {decision &&
            !targetClubId &&
            activeClubs.length > 0 &&
            (choose || listOnly) && (
              <div className="flex justify-center py-4">
                <MyClubLinks clubs={activeClubs} />
              </div>
            )}
          {body}
        </div>

        {incomingTransfersQuery.error ? (
          <ClubQueryProblem
            code={clubErrorCode(incomingTransfersQuery.error)}
            onRetry={() => void incomingTransfersQuery.refetch()}
            isRetrying={incomingTransfersQuery.isFetching}
          />
        ) : (
          (incomingTransfersQuery.data?.length ?? 0) > 0 && (
            <section className="mt-6 rounded-arena-card border border-arena-primary/30 bg-arena-surface p-4">
              <div className="mb-3 flex items-center gap-2 text-arena-meta font-bold uppercase tracking-wider text-arena-primary">
                <ArrowLeftRight size={14} aria-hidden="true" />
                {tLifecycle("incoming.title")}
              </div>
              <div className="flex flex-col gap-3">
                {incomingTransfersQuery.data?.map(req => (
                  <div
                    key={req.transferId}
                    className="flex flex-col justify-between gap-3 rounded-arena-control border border-arena-border bg-arena-bg/60 p-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 wrap-anywhere">
                      <p className="text-arena-body font-bold text-arena-text">
                        {req.clubName}
                      </p>
                      <p className="text-arena-meta text-arena-text-sec">
                        {tLifecycle("incoming.subtitle", {
                          from: req.fromName,
                          date: formatArenaDate(req.expiresAt, locale, {
                            showTime: false,
                            showYear: true,
                          }),
                        })}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        disabled={isResponding}
                        aria-busy={isBusy(`decline:${req.transferId}`)}
                        onClick={() => {
                          setRespondingTo(`decline:${req.transferId}`);
                          startResponding(async () => {
                            const res = await declineClubOwnershipTransferById({
                              transferId: req.transferId,
                            });
                            if (res.success) {
                              toast.success(tLifecycle("incoming.declined"));
                              await queryClient.invalidateQueries({
                                queryKey: [
                                  "club-lifecycle",
                                  "incoming-transfers",
                                ],
                              });
                            } else {
                              toast.error(tLifecycle("errors.UNKNOWN"));
                            }
                          });
                        }}
                        className="press inline-flex min-h-11 items-center gap-1 rounded-arena-control border border-arena-border bg-arena-surface px-3 text-arena-meta font-semibold text-arena-text-sec hover:text-arena-text"
                      >
                        {isBusy(`decline:${req.transferId}`) ? (
                          <Loader className="size-3.25" />
                        ) : (
                          <X size={13} aria-hidden="true" />
                        )}
                        {tLifecycle("incoming.decline")}
                      </button>
                      <button
                        type="button"
                        disabled={isResponding}
                        aria-busy={isBusy(`accept:${req.transferId}`)}
                        onClick={() => {
                          setRespondingTo(`accept:${req.transferId}`);
                          startResponding(async () => {
                            const res = await acceptClubOwnershipTransferById({
                              transferId: req.transferId,
                            });
                            if (res.success) {
                              toast.success(tLifecycle("incoming.accepted"));
                              await Promise.all([
                                queryClient.invalidateQueries({
                                  queryKey: clubCalendarKeys.myClubs(),
                                }),
                                queryClient.invalidateQueries({
                                  queryKey: [
                                    "club-lifecycle",
                                    "incoming-transfers",
                                  ],
                                }),
                              ]);
                              router.push(
                                `/arena/club/${res.data.clubId}/settings`,
                              );
                            } else {
                              toast.error(tLifecycle("errors.UNKNOWN"));
                            }
                          });
                        }}
                        className="press inline-flex min-h-11 items-center gap-1 rounded-arena-control bg-arena-primary px-3 text-arena-meta font-bold text-arena-on-primary hover:bg-arena-primary/90"
                      >
                        {isBusy(`accept:${req.transferId}`) ? (
                          <Loader className="size-3.25" />
                        ) : (
                          <Check size={13} aria-hidden="true" />
                        )}
                        {tLifecycle("incoming.accept")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )
        )}

        {archivedClubs.length > 0 && (
          <section className="mt-6 rounded-arena-card border border-arena-border bg-arena-surface p-4">
            <div className="mb-3 flex items-center gap-2 text-arena-meta font-bold uppercase tracking-wider text-arena-text-muted">
              <Archive size={14} aria-hidden="true" />
              {tLifecycle("archivedSection.title")}
            </div>
            <div className="flex flex-col gap-2">
              {archivedClubs.map(club => (
                <Link
                  key={club.id}
                  href={`/arena/club/${club.id}/settings`}
                  className="press flex items-center justify-between gap-3 rounded-arena-control border border-arena-border/80 bg-arena-bg/60 px-3.5 py-2.5 text-arena-body font-semibold text-arena-text hover:border-arena-primary/40"
                >
                  <div className="min-w-0">
                    <p className="wrap-anywhere">{club.name}</p>
                    {club.archivedAt && (
                      <p className="text-arena-label font-normal text-arena-text-muted">
                        {formatArenaDate(club.archivedAt, locale, {
                          showTime: false,
                          showYear: true,
                        })}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-arena-meta font-bold text-arena-primary">
                    {club.isOwner
                      ? tLifecycle("archivedSection.manage")
                      : tLifecycle("archivedSection.view")}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
      {newTeam && accountId && (
        <CreateTeamSheet
          expectedAccountId={accountId}
          onClose={() => setNewTeam(false)}
          onCreated={() => {
            setNewTeam(false);
            setCreating(true);
          }}
        />
      )}
      {creating && decision?.kind === "create" && eligible && accountId && (
        <CreateClubSheet
          key={decision.teamId}
          setup={{ accountId, destinations: decision.joinableClubs }}
          teamId={decision.teamId}
          teamName={decision.teamName}
          onClose={() => setCreating(false)}
        />
      )}
    </div>
  );
}

"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ArrowLeftRight, Check, Users, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import {
  acceptClubOwnershipTransferById,
  declineClubOwnershipTransferById,
  listMyIncomingClubTransfers,
} from "@/actions/club-transfer.actions";
import { listMyClubs } from "@/actions/clubs.actions";
import { ClubCrestIcon } from "@/components/arena/club-crest-icon";
import { Cta } from "@/components/arena/cta";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { Loader } from "@/components/ui/loader";
import { useTeams } from "@/hooks/use-teams";
import { useToast } from "@/hooks/use-toast-custom";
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
import { JoinClubOptions, MyClubLinks } from "./join-club-options";

/**
 * "Clube" entry point. Opens the club of the active team, offers the team
 * owner to create one, or explains why there is no club to show.
 */
export function ClubEntry() {
  const t = useTranslations("arenaClubCalendar.entry");
  const tLifecycle = useTranslations("clubLifecycle");
  const format = useFormatter();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: sessionData, isPending: isSessionPending } = useSession();
  const {
    activeTeam,
    activeTeamId,
    myTeams,
    isLoading: teamsLoading,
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
  const [isResponding, startResponding] = useTransition();
  const [respondingTo, setRespondingTo] = useState<string>();
  const isBusy = (key: string) => isResponding && respondingTo === key;

  const waitingForTeam =
    teamsLoading || (myTeams.length > 0 && activeTeamId === null);
  const isLoading = clubsQuery.isLoading || waitingForTeam || isSessionPending;

  const decision =
    isLoading || !clubsQuery.data
      ? null
      : decideClubEntry({
          clubs: activeClubs,
          archivedClubs,
          activeTeam: activeTeam
            ? {
                id: activeTeam.id,
                name: activeTeam.name,
                ownerId: activeTeam.ownerId,
              }
            : null,
          userId: sessionData?.user?.id ?? null,
        });

  const canOfferJoin =
    decision?.kind === "create" && decision.joinableClubs.length > 0;
  // The server confirms the team is still free before offering to join.
  const attachableQuery = useAttachableTeams(canOfferJoin);
  const joinableClubs =
    decision?.kind === "create" &&
    attachableQuery.data?.some(team => team.id === decision.teamId)
      ? decision.joinableClubs
      : [];

  const targetClubId = decision?.kind === "club" ? decision.clubId : null;
  useEffect(() => {
    if (targetClubId) router.replace(`/arena/club/${targetClubId}`);
  }, [targetClubId, router]);

  let body: React.ReactNode;
  const failedQuery = clubsQuery.error
    ? clubsQuery
    : canOfferJoin && attachableQuery.error
      ? attachableQuery
      : null;
  if (failedQuery) {
    body = (
      <ClubQueryProblem
        code={clubErrorCode(failedQuery.error)}
        onRetry={() => void failedQuery.refetch()}
        isRetrying={failedQuery.isFetching}
      />
    );
  } else if (
    !decision ||
    decision.kind === "club" ||
    (canOfferJoin && attachableQuery.isLoading)
  ) {
    body = <ClubSkeletonRows rows={3} />;
  } else if (decision.kind === "create" && joinableClubs.length > 0) {
    body = (
      <JoinClubOptions
        teamId={decision.teamId}
        teamName={decision.teamName}
        joinableClubs={joinableClubs}
        myClubs={decision.myClubs}
        onCreate={() => setCreating(true)}
      />
    );
  } else if (decision.kind === "create") {
    body = (
      <ArenaEmptyState
        icon={ClubCrestIcon}
        title={t("createTitle")}
        description={t("createDescription", { team: decision.teamName })}
        className="py-10"
        action={
          <div className="flex flex-col items-center gap-4">
            <Cta
              size="md"
              className="btn-press"
              onClick={() => setCreating(true)}
            >
              {t("createCta")}
            </Cta>
            <MyClubLinks clubs={decision.myClubs} />
          </div>
        }
      />
    );
  } else {
    body = (
      <ArenaEmptyState
        icon={Users}
        title={t(
          decision.reason === "noTeam" ? "noTeamTitle" : "notOwnerTitle",
        )}
        description={t(
          decision.reason === "noTeam"
            ? "noTeamDescription"
            : "notOwnerDescription",
        )}
        className="py-10"
        action={
          <Link
            href="/arena"
            className={cn(
              CLUB_LINK_BUTTON_CLASS,
              "min-h-11 rounded-[10px] border border-arena-border bg-arena-surface px-4 text-xs text-arena-text-sec hover:bg-arena-surface-el",
            )}
          >
            {t("backToDashboard")}
          </Link>
        }
      />
    );
  }

  return (
    <div className="jb-page">
      <div className="jb-page-inner mx-auto max-w-xl">
        <header className="jb-topbar">
          <div>
            <div className="jb-kicker">{t("kicker")}</div>
            <h1 className="jb-title">{t("title")}</h1>
          </div>
        </header>
        <div aria-live="polite">{body}</div>

        {incomingTransfersQuery.error ? (
          <ClubQueryProblem
            code={clubErrorCode(incomingTransfersQuery.error)}
            onRetry={() => void incomingTransfersQuery.refetch()}
            isRetrying={incomingTransfersQuery.isFetching}
          />
        ) : (
          (incomingTransfersQuery.data?.length ?? 0) > 0 && (
            <section className="mt-6 rounded-2xl border border-arena-primary/30 bg-arena-surface p-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-arena-primary">
                <ArrowLeftRight size={14} aria-hidden="true" />
                {tLifecycle("incoming.title")}
              </div>
              <div className="flex flex-col gap-3">
                {incomingTransfersQuery.data?.map(req => (
                  <div
                    key={req.transferId}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-arena-border bg-arena-bg/60 p-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-bold text-arena-text">
                        {req.clubName}
                      </p>
                      <p className="text-xs text-arena-text-sec">
                        {tLifecycle("incoming.subtitle", {
                          from: req.fromName,
                          date: format.dateTime(new Date(req.expiresAt), {
                            dateStyle: "medium",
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
                        className="press inline-flex min-h-11 items-center gap-1 rounded-xl border border-arena-border bg-arena-surface px-3 text-xs font-semibold text-arena-text-sec hover:text-arena-text"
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
                        className="press inline-flex min-h-11 items-center gap-1 rounded-xl bg-arena-primary px-3 text-xs font-bold text-arena-on-primary hover:bg-arena-primary/90"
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
          <section className="mt-6 rounded-2xl border border-arena-border bg-arena-surface p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-arena-text-muted">
              <Archive size={14} aria-hidden="true" />
              {tLifecycle("archivedSection.title")}
            </div>
            <div className="flex flex-col gap-2">
              {archivedClubs.map(club => (
                <Link
                  key={club.id}
                  href={`/arena/club/${club.id}/settings`}
                  className="press flex items-center justify-between gap-3 rounded-xl border border-arena-border/80 bg-arena-bg/60 px-3.5 py-2.5 text-sm font-semibold text-arena-text hover:border-arena-primary/40"
                >
                  <div className="min-w-0">
                    <p className="wrap-anywhere">{club.name}</p>
                    {club.archivedAt && (
                      <p className="text-[11px] font-normal text-arena-text-muted">
                        {format.dateTime(new Date(club.archivedAt), {
                          dateStyle: "medium",
                        })}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs font-bold text-arena-primary">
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
      {creating && decision?.kind === "create" && (
        <CreateClubSheet
          teamId={decision.teamId}
          teamName={decision.teamName}
          onClose={() => setCreating(false)}
        />
      )}
    </div>
  );
}

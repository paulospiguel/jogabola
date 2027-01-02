"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArchiveRestore,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Crown,
  Lock,
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import {
  archiveClub,
  deleteClubPermanently,
  getClubLifecycleStatus,
  reactivateClub,
  updateClubProfile,
} from "@/actions/club-lifecycle.actions";
import {
  getPendingClubTransfer,
  type PendingClubTransfer,
} from "@/actions/club-transfer.actions";
import { JbAvatar } from "@/components/arena/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingAnnouncement } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast-custom";
import { teamNameMatches } from "@/lib/transfer-ui";
import { cn } from "@/lib/utils";
import { clubCalendarKeys } from "../_hooks/use-club-calendar";
import { clubErrorCode } from "../_utils/club-action-error";
import { ClubQueryProblem } from "./club-ui";
import { TransferClubSheet } from "./transfer-club-sheet";

const CLUB_LIFECYCLE_ERROR_CODES = new Set([
  "CLUB_NAME_MISMATCH",
  "CLUB_HAS_TEAMS_OR_FIXTURES",
  "CLUB_ARCHIVED",
  "CLUB_NOT_ARCHIVED",
  "CLUB_NOT_FOUND",
  "FORBIDDEN",
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
]);

function clubLifecycleErrorKey(code: string | undefined): string {
  return code && CLUB_LIFECYCLE_ERROR_CODES.has(code)
    ? `errors.${code}`
    : "errors.UNKNOWN";
}

export function ClubLifecyclePanel({ clubId }: { clubId: number }) {
  const t = useTranslations("clubLifecycle");
  const format = useFormatter();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const lifecycleQuery = useQuery({
    queryKey: ["club-lifecycle", clubId],
    queryFn: async () => {
      const res = await getClubLifecycleStatus({ clubId });
      if (!res.success) throw new Error(res.error.code);
      return res.data;
    },
    staleTime: 30_000,
  });

  const data = lifecycleQuery.data;
  const isOwner = Boolean(data?.isOwner);
  const isArchived = Boolean(data?.club.archivedAt);

  const pendingTransferQuery = useQuery({
    queryKey: ["club-transfer-pending", clubId],
    queryFn: async (): Promise<PendingClubTransfer | null> => {
      const res = await getPendingClubTransfer({ clubId });
      if (!res.success) throw new Error(res.error.code);
      return res.data;
    },
    enabled: isOwner && !isArchived,
    staleTime: 30_000,
  });

  const [draftClubName, setDraftClubName] = useState<string | null>(null);
  const [confirmDeleteName, setConfirmDeleteName] = useState("");
  const [transferSheetOpen, setTransferSheetOpen] = useState(false);
  const [isSaving, startSaving] = useTransition();
  const [isArchiving, startArchiving] = useTransition();
  const [isReactivating, startReactivating] = useTransition();
  const [isDeleting, startDeleting] = useTransition();

  if (lifecycleQuery.isError) {
    return (
      <section className="mt-2">
        <ClubQueryProblem
          code={clubErrorCode(lifecycleQuery.error)}
          onRetry={() => void lifecycleQuery.refetch()}
          isRetrying={lifecycleQuery.isFetching}
        />
      </section>
    );
  }

  if (lifecycleQuery.isLoading || !data) {
    return (
      <section className="jb-card mt-2 p-5">
        <LoadingAnnouncement />
        <Skeleton className="h-24 rounded-arena-control bg-arena-surface-el/60" />
      </section>
    );
  }

  const clubNameInput = draftClubName ?? data.club.name;

  async function refreshAll() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["club-lifecycle", clubId] }),
      queryClient.invalidateQueries({
        queryKey: ["club-transfer-pending", clubId],
      }),
      queryClient.invalidateQueries({ queryKey: clubCalendarKeys.myClubs() }),
    ]);
    router.refresh();
  }

  function handleSaveClubName() {
    startSaving(async () => {
      const res = await updateClubProfile({ clubId, name: clubNameInput });
      if (res.success) {
        setDraftClubName(null);
        toast.success(t("feedback.saved"));
        await refreshAll();
      } else {
        toast.error(t(clubLifecycleErrorKey(res.error.code)));
      }
    });
  }

  function handleArchiveClub() {
    startArchiving(async () => {
      const res = await archiveClub({ clubId });
      if (res.success) {
        toast.success(t("feedback.archived"));
        await refreshAll();
      } else {
        toast.error(t(clubLifecycleErrorKey(res.error.code)));
      }
    });
  }

  function handleReactivateClub() {
    startReactivating(async () => {
      const res = await reactivateClub({ clubId });
      if (res.success) {
        toast.success(t("feedback.reactivated"));
        await refreshAll();
      } else {
        toast.error(t(clubLifecycleErrorKey(res.error.code)));
      }
    });
  }

  function handleDeleteClub() {
    startDeleting(async () => {
      const res = await deleteClubPermanently({
        clubId,
        confirmName: confirmDeleteName,
      });
      if (res.success) {
        toast.success(t("feedback.deleted"));
        await queryClient.invalidateQueries({
          queryKey: clubCalendarKeys.myClubs(),
        });
        router.push("/arena/club");
        router.refresh();
      } else {
        toast.error(t(clubLifecycleErrorKey(res.error.code)));
      }
    });
  }

  const canSubmitDelete =
    data.decision?.canDelete === true &&
    teamNameMatches(confirmDeleteName, data.club.name);

  return (
    <section className="mt-2 flex min-w-0 flex-col gap-5 wrap-anywhere border-t border-dashed border-arena-border/80 pt-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="jb-kicker">{t("kicker")}</span>
          <h2 className="mt-0.5 text-arena-section font-bold text-arena-text">
            {t("title")}
          </h2>
          <p className="text-arena-meta text-arena-text-muted">
            {t("subtitle")}
          </p>
        </div>
        {(!isOwner || isArchived) && (
          <Lock
            size={15}
            className="shrink-0 text-arena-text-muted"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 md:items-start">
        {/* Club owner & profile name */}
        <div className="jb-card flex min-w-0 flex-col gap-4 p-3 sm:p-5">
          <div className="flex items-center gap-3 rounded-arena-control border border-arena-border/80 bg-arena-bg/60 p-3">
            {data.owner ? (
              <JbAvatar
                id={data.owner.id}
                name={data.owner.name}
                image={data.owner.image}
                size={40}
              />
            ) : (
              <span className="flex size-10 items-center justify-center rounded-full border border-arena-border bg-arena-surface-el text-arena-text-muted">
                <Crown size={16} aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-arena-label font-bold uppercase tracking-wider text-arena-text-muted">
                {t("ownerLabel")}
              </p>
              <p className="wrap-anywhere text-arena-body font-bold text-arena-text">
                {data.owner?.name ?? t("archivedNoOwner")}
              </p>
              {data.owner?.email && (
                <p className="wrap-anywhere text-arena-meta text-arena-text-muted">
                  {data.owner.email}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label
              htmlFor="club-profile-name"
              className="text-arena-label font-bold uppercase tracking-wider text-arena-text-muted"
            >
              {t("nameLabel")}
            </Label>
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row md:flex-col xl:flex-row">
              <Input
                id="club-profile-name"
                disabled={!isOwner || isArchived}
                value={clubNameInput}
                onChange={e => setDraftClubName(e.target.value)}
                className="min-h-11 rounded-arena-control border-arena-border bg-arena-surface-el/50 text-arena-text"
              />
              {isOwner && !isArchived && (
                <Button
                  loading={isSaving}
                  type="button"
                  disabled={
                    isSaving ||
                    clubNameInput.trim().length < 2 ||
                    clubNameInput.trim() === data.club.name
                  }
                  onClick={handleSaveClubName}
                  className="press h-auto min-h-11 min-w-0 shrink-0 whitespace-normal wrap-anywhere gap-1.5 rounded-arena-control bg-arena-primary px-4 text-arena-meta font-bold text-arena-on-primary hover:bg-arena-primary/90"
                >
                  {!isSaving && <Save size={14} aria-hidden="true" />}
                  {t("actions.save")}
                </Button>
              )}
            </div>
          </div>

          {!isOwner && (
            <p className="text-arena-meta text-arena-text-muted">
              {t("ownerOnlyHint")}
            </p>
          )}
        </div>

        {/* Owner-only Transfer + Closure / Reactivate */}
        {isOwner && data.decision && data.facts && (
          <div className="flex flex-col gap-4">
            {!isArchived && (
              <div className="rounded-arena-card border border-arena-border bg-arena-surface p-5">
                <div className="flex items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-arena-control border border-arena-highlight/25 bg-arena-highlight/10 text-arena-highlight">
                    <ArrowLeftRight
                      size={18}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-arena-body font-bold text-arena-text">
                      {t("transfer.title")}
                    </h3>
                    {pendingTransferQuery.data ? (
                      <p className="mt-0.5 flex items-start gap-1 text-arena-meta text-arena-text-sec">
                        <Clock
                          size={11}
                          className="mt-[3px] shrink-0"
                          aria-hidden="true"
                        />
                        {t("transfer.pendingSummary", {
                          recipient:
                            pendingTransferQuery.data.toName ??
                            pendingTransferQuery.data.toEmail ??
                            "",
                          date: format.dateTime(
                            new Date(pendingTransferQuery.data.expiresAt),
                            { dateStyle: "long" },
                          ),
                        })}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-arena-meta text-arena-text-muted">
                        {t("transfer.subtitle")}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTransferSheetOpen(true)}
                  className="press btn-press mt-3 inline-flex min-h-11 w-full min-w-0 whitespace-normal wrap-anywhere items-center justify-center gap-1.5 rounded-arena-control border border-arena-border bg-arena-surface-el px-4 text-arena-meta font-bold text-arena-text transition-colors hover:border-arena-primary/30 hover:bg-arena-primary/5"
                >
                  <ArrowLeftRight size={14} aria-hidden="true" />
                  {pendingTransferQuery.data
                    ? t("transfer.viewPending")
                    : t("transfer.cta")}
                </button>
              </div>
            )}

            <div
              className={cn(
                "rounded-arena-card border p-5",
                isArchived
                  ? "border-arena-primary/30 bg-arena-surface"
                  : data.decision.canDelete
                    ? "border-arena-danger/30 bg-arena-danger/5"
                    : "border-arena-warning/30 bg-arena-surface",
              )}
            >
              {isArchived ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-start gap-3">
                    <Archive
                      size={18}
                      className="mt-0.5 shrink-0 text-arena-warning"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-arena-body font-bold text-arena-text">
                        {t("closure.archivedTitle")}
                      </h3>
                      <p className="mt-1 text-arena-meta leading-relaxed text-arena-text-sec">
                        {t("closure.archivedDescription")}
                      </p>
                    </div>
                  </div>
                  <Button
                    loading={isReactivating}
                    type="button"
                    disabled={isReactivating}
                    onClick={handleReactivateClub}
                    className="press h-auto min-h-11 min-w-0 w-full whitespace-normal wrap-anywhere gap-1.5 rounded-arena-control bg-arena-primary text-arena-meta font-bold text-arena-on-primary hover:bg-arena-primary/90"
                  >
                    {!isReactivating && (
                      <ArchiveRestore size={14} aria-hidden="true" />
                    )}
                    {t("actions.reactivate")}
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-arena-control border",
                        data.decision.canDelete
                          ? "border-arena-danger/35 bg-arena-danger/15 text-arena-danger"
                          : "border-arena-warning/35 bg-arena-warning/15 text-arena-warning",
                      )}
                    >
                      {data.decision.canDelete ? (
                        <Trash2 size={18} aria-hidden="true" />
                      ) : (
                        <ShieldAlert size={18} aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-arena-body font-bold text-arena-text">
                        {t("closure.title")}
                      </h3>
                      <p className="mt-1 text-arena-meta leading-relaxed text-arena-text-sec">
                        {data.decision.canDelete
                          ? t("closure.emptyDescription")
                          : t("closure.historyProtectedDescription", {
                              teams: data.facts.teamsCount,
                              fixtures: data.facts.fixturesCount,
                            })}
                      </p>
                    </div>
                  </div>

                  {data.decision.canDelete ? (
                    <div className="mt-4 flex flex-col gap-3">
                      <div className="flex flex-col gap-1.5">
                        <Label
                          htmlFor="confirm-delete-club"
                          className="text-arena-label font-semibold text-arena-text-sec"
                        >
                          {t("closure.confirmNameLabel", {
                            name: data.club.name,
                          })}
                        </Label>
                        <Input
                          id="confirm-delete-club"
                          value={confirmDeleteName}
                          onChange={e => setConfirmDeleteName(e.target.value)}
                          placeholder={data.club.name}
                          className="min-h-11 rounded-arena-control border-arena-border bg-arena-bg text-arena-body text-arena-text"
                        />
                      </div>
                      <Button
                        loading={isDeleting}
                        type="button"
                        variant="outline"
                        disabled={!canSubmitDelete || isDeleting}
                        onClick={handleDeleteClub}
                        className="press h-auto min-h-11 min-w-0 w-full whitespace-normal wrap-anywhere gap-1.5 rounded-arena-control border-arena-danger/45 bg-arena-danger/10 text-arena-meta font-bold text-arena-danger hover:bg-arena-danger hover:text-arena-text"
                      >
                        {!isDeleting && <Trash2 size={14} aria-hidden="true" />}
                        {t("actions.deletePermanently")}
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-col gap-3">
                      <div className="flex items-start gap-2 rounded-arena-control border border-arena-primary/25 bg-arena-primary/8 px-3 py-2.5 text-arena-meta text-arena-text-sec">
                        <CheckCircle2
                          size={14}
                          className="mt-0.5 shrink-0 text-arena-primary"
                          aria-hidden="true"
                        />
                        <span>{t("closure.historyGuarantee")}</span>
                      </div>
                      <Button
                        loading={isArchiving}
                        type="button"
                        variant="outline"
                        disabled={isArchiving}
                        onClick={handleArchiveClub}
                        className="press h-auto min-h-11 min-w-0 w-full whitespace-normal wrap-anywhere gap-1.5 rounded-arena-control border-arena-warning/45 bg-arena-warning/10 text-arena-meta font-bold text-arena-warning hover:bg-arena-warning hover:text-arena-bg"
                      >
                        {!isArchiving && (
                          <Archive size={14} aria-hidden="true" />
                        )}
                        {t("actions.archive")}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {transferSheetOpen && (
        <TransferClubSheet
          clubId={clubId}
          clubName={data.club.name}
          candidates={data.candidates}
          pending={pendingTransferQuery.data ?? null}
          onClose={() => setTransferSheetOpen(false)}
          onChanged={refreshAll}
        />
      )}
    </section>
  );
}

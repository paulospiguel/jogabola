"use client";

import { ChevronRight, Clock, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import {
  type AccountDeletionBlockers,
  cancelTransferRequest,
  deleteAccount,
  getAccountDeletionBlockers,
} from "@/actions/account.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Loader } from "@/components/ui/loader";
import { LoadingStatus } from "@/components/ui/page-loader";
import { authClient } from "@/lib/auth-client";

export interface PendingTransfer {
  id: number;
  newEmail: string;
  createdAt: Date;
  expiresAt: Date;
}

interface DangerZoneProps {
  pendingTransfer: PendingTransfer | null;
}

export function DangerZone({
  pendingTransfer: initialPending,
}: DangerZoneProps) {
  const t = useTranslations();
  const format = useFormatter();
  const router = useRouter();
  const [transferOpen, setTransferOpen] = useState(false);
  const [isDeleting, startDelete] = useTransition();
  const [isCancelling, startCancel] = useTransition();
  const [pending, setPending] = useState<PendingTransfer | null>(
    initialPending,
  );
  const [error, setError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [blockers, setBlockers] = useState<AccountDeletionBlockers | null>(
    null,
  );
  const [blockerCheckFailed, setBlockerCheckFailed] = useState(false);
  const [isCheckingBlockers, setIsCheckingBlockers] = useState(false);

  const hasActiveBlockers = Boolean(
    blockers &&
      (blockers.activeTeams.length > 0 || blockers.activeClubs.length > 0),
  );
  const cannotConfirmDelete =
    isCheckingBlockers || isDeleting || blockerCheckFailed || blockers === null;

  const profileDangerZoneLabel = (sentence: string) => {
    return t(`profileDangerZone.${sentence}`);
  };

  const commonLabel = (sentence: string) => {
    return t(`common.${sentence}`);
  };

  async function handleDeleteDialogOpenChange(open: boolean) {
    if (isDeleting) return;
    setDeleteDialogOpen(open);
    if (open) {
      setError(null);
      setBlockerCheckFailed(false);
      setBlockers(null);
      setIsCheckingBlockers(true);
      try {
        const res = await getAccountDeletionBlockers({});
        if (res.success) {
          setBlockers(res.data);
        } else {
          setBlockers(null);
          setBlockerCheckFailed(true);
        }
      } catch {
        setBlockers(null);
        setBlockerCheckFailed(true);
      } finally {
        setIsCheckingBlockers(false);
      }
    }
  }

  async function handleDelete() {
    setError(null);
    startDelete(async () => {
      try {
        const result = await deleteAccount({});
        if (result.success) {
          await authClient.signOut();
          window.location.href = "/auth";
        } else if (result.error?.code === "ACCOUNT_HAS_ACTIVE_OWNED_SPACES") {
          const latest = await getAccountDeletionBlockers({});
          if (latest.success) {
            setBlockers(latest.data);
            setBlockerCheckFailed(false);
          } else {
            setBlockers(null);
            setBlockerCheckFailed(true);
          }
        } else {
          setDeleteDialogOpen(false);
          setError(
            result.error?.code === "SUBSCRIPTION_CANCEL_FAILED"
              ? "SUBSCRIPTION_CANCEL_FAILED"
              : "DELETE_FAILED",
          );
        }
      } catch {
        setDeleteDialogOpen(false);
        setError("DELETE_FAILED");
      }
    });
  }

  function handleCancel() {
    if (!pending) return;
    setError(null);
    startCancel(async () => {
      try {
        const result = await cancelTransferRequest({ requestId: pending.id });
        if (result.success) {
          setPending(null);
          setTransferOpen(false);
          router.refresh();
          return;
        }
      } catch {}
      setError("CANCEL_FAILED");
    });
  }
  return (
    <section>
      {pending && (
        <>
          <button
            type="button"
            className="press pf-row pf-entry"
            onClick={() => {
              setTransferOpen(true);
              setError(null);
            }}
          >
            <Clock className="pf-icon" />
            <span>
              <b>{profileDangerZoneLabel("transfer.title")}</b>
              <small>{profileDangerZoneLabel("transfer.pending.title")}</small>
            </span>
            <ChevronRight size={17} />
          </button>
          {transferOpen && (
            <BottomSheet
              title={profileDangerZoneLabel("transfer.title")}
              onClose={() => {
                if (!isCancelling) setTransferOpen(false);
              }}
            >
              <div className="pf-stack pf-scroll pf-account break-words py-3">
                <div className="pf-inline">
                  <Clock size={18} />
                  {profileDangerZoneLabel("transfer.pending.title")}
                </div>
                <p className="pf-muted">
                  {profileDangerZoneLabel("transfer.pending.description")}{" "}
                  {pending.newEmail}
                </p>
                <p className="pf-muted">
                  {t("profileDangerZone.transfer.pending.expiresAt", {
                    date: format.dateTime(new Date(pending.expiresAt), {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                  })}
                </p>
                <button
                  type="button"
                  className="press pf-button bg-arena-danger! text-arena-on-primary!"
                  disabled={isCancelling}
                  onClick={handleCancel}
                >
                  {t("profileV5.cancelRequest")}
                </button>
                {error && <p role="alert">{commonLabel("error.generic")}</p>}
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => setTransferOpen(false)}
                  className="press pf-soft"
                >
                  {t("profileV5.backPrefs")}
                </button>
              </div>
            </BottomSheet>
          )}
        </>
      )}
      <AlertDialog
        open={deleteDialogOpen}
        onOpenChange={handleDeleteDialogOpenChange}
      >
        <AlertDialogTrigger asChild>
          <button
            type="button"
            className="pf-row pf-danger press"
            disabled={isDeleting}
          >
            <Trash2 className="pf-icon" />
            <span>
              <b>{profileDangerZoneLabel("delete.title")}</b>
              <small>{t("profileV5.deleteHint")}</small>
            </span>
            <ChevronRight size={17} />
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent
          aria-describedby="pf-account-delete-info"
          className="pf-account-alert border-arena-danger/30 bg-arena-surface shadow-2xl"
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="text-arena-text">
              {hasActiveBlockers
                ? t("profileV5.accountBlock")
                : profileDangerZoneLabel("delete.confirm.title")}
            </AlertDialogTitle>
            <AlertDialogDescription
              id="pf-account-delete-info"
              className="text-arena-text-sec"
            >
              {hasActiveBlockers
                ? t("profileV5.accountBlockHint")
                : profileDangerZoneLabel("delete.confirm.description")}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {isCheckingBlockers ? (
            <LoadingStatus
              label={profileDangerZoneLabel("delete.blocked.checking")}
              className="py-2 text-arena-meta text-arena-text-muted"
            />
          ) : blockerCheckFailed ? (
            <p
              role="alert"
              className="text-arena-meta font-medium text-arena-danger"
            >
              {commonLabel("error.generic")}
            </p>
          ) : (
            hasActiveBlockers &&
            blockers && (
              <div className="flex flex-col gap-2.5 rounded-arena-control border border-arena-warning/30 bg-arena-warning/8 p-3 text-arena-meta">
                {blockers.activeTeams.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 font-bold text-arena-text">
                      <span>
                        {profileDangerZoneLabel("delete.blocked.teams")}
                      </span>
                    </div>
                    <ul className="list-disc pl-4 text-arena-text-sec">
                      {blockers.activeTeams.map(team => (
                        <li key={team.id}>
                          <Link
                            href={`/arena/team?teamId=${team.id}`}
                            onClick={() => setDeleteDialogOpen(false)}
                            className="press min-h-11 flex items-center justify-between gap-2 text-arena-primary hover:underline"
                          >
                            {team.name}
                            <ChevronRight size={16} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {blockers.activeClubs.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 font-bold text-arena-text">
                      <span>
                        {profileDangerZoneLabel("delete.blocked.clubs")}
                      </span>
                      <Link
                        href="/arena/club"
                        onClick={() => setDeleteDialogOpen(false)}
                        className="text-arena-primary hover:underline"
                      >
                        {profileDangerZoneLabel("delete.blocked.manageClubs")}
                      </Link>
                    </div>
                    <ul className="list-disc pl-4 text-arena-text-sec">
                      {blockers.activeClubs.map(club => (
                        <li key={club.id}>
                          <Link
                            href={`/arena/club/${club.id}/settings`}
                            onClick={() => setDeleteDialogOpen(false)}
                            className="press min-h-11 flex items-center hover:underline"
                          >
                            {club.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )
          )}

          {!hasActiveBlockers && blockers?.hasSubscription && (
            <p className="rounded-arena-control border border-arena-warning/30 bg-arena-warning/8 p-3 text-arena-meta text-arena-text">
              {profileDangerZoneLabel("delete.subscription.notice")}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isDeleting}
              className="press min-h-11 border-arena-border bg-transparent text-arena-text hover:bg-arena-surface-el"
            >
              {hasActiveBlockers
                ? t("profileV5.backAccount")
                : commonLabel("cancel")}
            </AlertDialogCancel>
            {!hasActiveBlockers &&
              !blockerCheckFailed &&
              !isCheckingBlockers && (
                <AlertDialogAction
                  aria-busy={isDeleting}
                  disabled={cannotConfirmDelete}
                  className="press min-h-11 bg-arena-danger text-arena-on-primary hover:bg-arena-danger/90"
                  onClick={e => {
                    e.preventDefault();
                    void handleDelete();
                  }}
                >
                  {isDeleting && <Loader />}
                  {profileDangerZoneLabel("delete.confirm.action")}
                </AlertDialogAction>
              )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {error === "DELETE_FAILED" && (
        <p role="alert">{commonLabel("error.generic")}</p>
      )}
      {error === "SUBSCRIPTION_CANCEL_FAILED" && (
        <p role="alert">
          {profileDangerZoneLabel("delete.subscription.failed")}
        </p>
      )}
    </section>
  );
}

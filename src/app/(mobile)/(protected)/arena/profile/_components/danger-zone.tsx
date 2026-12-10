"use client";

import { AlertTriangle, Clock, Loader2, Mail, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import {
  type AccountDeletionBlockers,
  cancelTransferRequest,
  deleteAccount,
  getAccountDeletionBlockers,
  transferAccount,
} from "@/actions/account.actions";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  const [newEmail, setNewEmail] = useState("");
  const [isDeleting, startDelete] = useTransition();
  const [isTransferring, startTransfer] = useTransition();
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
    setDeleteDialogOpen(open);
    if (open) {
      setError(null);
      setBlockerCheckFailed(false);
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
        setError("DELETE_FAILED");
      }
    });
  }

  async function handleTransfer() {
    if (!newEmail) return;
    startTransfer(async () => {
      setError(null);
      const result = await transferAccount({ newEmail });
      if (result.success) {
        setPending({
          id: Date.now(), // optimistic — server will revalidate
          newEmail,
          createdAt: new Date(),
          expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
        });
        setNewEmail("");
      } else {
        setError(result.error?.code || "TRANSFER_FAILED");
      }
    });
  }

  async function handleCancel() {
    if (!pending) return;
    startCancel(async () => {
      const result = await cancelTransferRequest({ requestId: pending.id });
      if (result.success) {
        setPending(null);
      }
    });
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2 px-1">
        <AlertTriangle className="size-4 text-arena-danger" />
        <h2 className="text-sm font-bold uppercase tracking-wider text-arena-danger">
          {profileDangerZoneLabel("title")}
        </h2>
      </div>

      <div className="grid gap-4">
        {/* Account Transfer */}
        <div className="relative">
          <div className="absolute opacity-75 inset-0 z-10 flex items-center justify-center bg-arena-surface text-lg font-bold text-arena-text">
            {t("common.comingSoon")}
          </div>
          <div className="jb-card border-arena-border/50 p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-bold text-arena-text">
                  {profileDangerZoneLabel("transfer.title")}
                </h3>
                <p className="text-sm text-arena-text-sec">
                  {profileDangerZoneLabel("transfer.description")}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {pending ? (
                /* Persistent pending transfer message */
                <div className="rounded-xl border border-arena-warning/25 bg-arena-warning/8 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-arena-warning/15">
                        <Clock size={15} className="text-arena-warning" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-arena-text">
                          {profileDangerZoneLabel("transfer.pending.title")}
                        </p>
                        <p className="text-xs text-arena-text-muted">
                          {profileDangerZoneLabel(
                            "transfer.pending.description",
                          )}{" "}
                          <span className="font-mono font-semibold text-arena-warning">
                            {pending.newEmail}
                          </span>
                        </p>
                        <p className="text-[11px] text-arena-text-muted">
                          {t("profileDangerZone.transfer.pending.expiresAt", {
                            date: format.dateTime(new Date(pending.expiresAt), {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            }),
                          })}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={isCancelling}
                      className="press flex shrink-0 items-center gap-1.5 rounded-lg border border-arena-danger/25 bg-arena-danger/10 px-2.5 py-1.5 text-[11px] font-semibold text-arena-danger transition-colors hover:bg-arena-danger/15 disabled:opacity-50"
                    >
                      {isCancelling ? (
                        <Loader2 size={11} className="animate-spin" />
                      ) : (
                        <X size={11} />
                      )}
                      {commonLabel("cancel")}
                    </button>
                  </div>
                </div>
              ) : (
                /* Transfer form */
                <div className="space-y-2">
                  <Label
                    className="text-arena-text-sec"
                    htmlFor="transfer-email"
                  >
                    {profileDangerZoneLabel("transfer.label")}
                  </Label>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Input
                      className="flex-1 border-arena-border bg-arena-surface text-arena-text"
                      id="transfer-email"
                      onChange={e => setNewEmail(e.target.value)}
                      placeholder={profileDangerZoneLabel(
                        "transfer.placeholder",
                      )}
                      type="email"
                      value={newEmail}
                    />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          className="bg-arena-surface-el text-arena-text hover:bg-arena-surface-el/80"
                          disabled={!newEmail || isTransferring}
                          variant="outline"
                        >
                          {isTransferring ? (
                            <Loader2 className="mr-2 size-4 animate-spin" />
                          ) : (
                            <Mail className="mr-2 size-4" />
                          )}
                          {profileDangerZoneLabel("transfer.button")}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="border-arena-border bg-arena-surface shadow-2xl">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-arena-text">
                            {profileDangerZoneLabel("transfer.confirm.title")}
                          </AlertDialogTitle>
                          <AlertDialogDescription className="text-arena-text-sec">
                            {profileDangerZoneLabel(
                              "transfer.confirm.description",
                            )}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="border-arena-border bg-transparent text-arena-text hover:bg-arena-surface-el">
                            {commonLabel("cancel")}
                          </AlertDialogCancel>
                          <AlertDialogAction
                            className="press bg-arena-primary text-arena-bg hover:bg-arena-primary/90"
                            onClick={handleTransfer}
                          >
                            {profileDangerZoneLabel("transfer.confirm.action")}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="text-xs font-medium text-arena-danger"
                >
                  {error === "EMAIL_ALREADY_IN_USE"
                    ? commonLabel("error.emailInUse")
                    : commonLabel("error.generic")}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Account Deletion */}
        <div className="jb-card border-arena-danger/25 bg-arena-danger/5 p-4">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h3 className="font-bold text-arena-danger">
                {profileDangerZoneLabel("delete.title")}
              </h3>
              <p className="text-sm text-arena-text-sec">
                {profileDangerZoneLabel("delete.description")}
              </p>
            </div>

            <AlertDialog
              open={deleteDialogOpen}
              onOpenChange={handleDeleteDialogOpenChange}
            >
              <AlertDialogTrigger asChild>
                <Button
                  className="press bg-arena-danger/10 text-arena-danger hover:bg-arena-danger hover:text-arena-text"
                  disabled={isDeleting}
                  variant="outline"
                >
                  {isDeleting ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <Trash2 className="mr-2 size-4" />
                  )}
                  {profileDangerZoneLabel("delete.button")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="border-arena-danger/30 bg-arena-surface shadow-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-arena-text">
                    {hasActiveBlockers
                      ? profileDangerZoneLabel("delete.blocked.title")
                      : profileDangerZoneLabel("delete.confirm.title")}
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-arena-text-sec">
                    {hasActiveBlockers
                      ? profileDangerZoneLabel("delete.blocked.description")
                      : profileDangerZoneLabel("delete.confirm.description")}
                  </AlertDialogDescription>
                </AlertDialogHeader>

                {isCheckingBlockers ? (
                  <div className="flex items-center gap-2 py-2 text-xs text-arena-text-muted">
                    <Loader2 className="size-4 animate-spin" />
                    {profileDangerZoneLabel("delete.blocked.checking")}
                  </div>
                ) : blockerCheckFailed ? (
                  <p
                    role="alert"
                    className="text-xs font-medium text-arena-danger"
                  >
                    {commonLabel("error.generic")}
                  </p>
                ) : (
                  hasActiveBlockers &&
                  blockers && (
                    <div className="flex flex-col gap-2.5 rounded-xl border border-arena-warning/30 bg-arena-warning/8 p-3 text-xs">
                      {blockers.activeTeams.length > 0 && (
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between gap-2 font-bold text-arena-text">
                            <span>
                              {profileDangerZoneLabel("delete.blocked.teams")}
                            </span>
                            <Link
                              href="/arena/team"
                              onClick={() => setDeleteDialogOpen(false)}
                              className="text-arena-primary hover:underline"
                            >
                              {profileDangerZoneLabel(
                                "delete.blocked.manageTeams",
                              )}
                            </Link>
                          </div>
                          <ul className="list-disc pl-4 text-arena-text-sec">
                            {blockers.activeTeams.map(team => (
                              <li key={team.id}>{team.name}</li>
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
                              {profileDangerZoneLabel(
                                "delete.blocked.manageClubs",
                              )}
                            </Link>
                          </div>
                          <ul className="list-disc pl-4 text-arena-text-sec">
                            {blockers.activeClubs.map(club => (
                              <li key={club.id}>
                                <Link
                                  href={`/arena/club/${club.id}/settings`}
                                  onClick={() => setDeleteDialogOpen(false)}
                                  className="hover:underline"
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

                <AlertDialogFooter>
                  <AlertDialogCancel className="press border-arena-border bg-transparent text-arena-text hover:bg-arena-surface-el">
                    {commonLabel("cancel")}
                  </AlertDialogCancel>
                  {!hasActiveBlockers && (
                    <AlertDialogAction
                      disabled={cannotConfirmDelete}
                      className="press bg-arena-danger text-arena-text hover:bg-arena-danger/90"
                      onClick={e => {
                        e.preventDefault();
                        void handleDelete();
                      }}
                    >
                      {profileDangerZoneLabel("delete.confirm.action")}
                    </AlertDialogAction>
                  )}
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  Clock,
  Mail,
  Users2,
  X,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useId, useState } from "react";
import {
  cancelClubOwnershipTransfer,
  type PendingClubTransfer,
  requestClubOwnershipTransfer,
} from "@/actions/club-transfer.actions";
import { JbAvatar } from "@/components/arena/avatar";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { staffLabelClass } from "@/components/arena/staff-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { ClubTransferCandidate } from "@/db/queries/club-lifecycle";
import { useToast } from "@/hooks/use-toast-custom";
import {
  looksLikeEmail,
  resolveRequestRecipient,
  teamNameMatches,
} from "@/lib/transfer-ui";
import { cn } from "@/lib/utils";

type RecipientMode = "member" | "email";

const CLUB_TRANSFER_ERROR_CODES = new Set([
  "CLUB_NAME_MISMATCH",
  "CLUB_ARCHIVED",
  "CLUB_NOT_FOUND",
  "FORBIDDEN",
  "TRANSFER_ALREADY_PENDING",
  "TRANSFER_NOT_FOUND",
  "TRANSFER_EXPIRED",
  "TRANSFER_NOT_FOR_YOU",
  "EMAIL_NOT_VERIFIED",
  "CANNOT_TRANSFER_TO_SELF",
  "RECIPIENT_NOT_MEMBER",
  "RECIPIENT_NOT_ELIGIBLE",
  "EMAIL_SEND_FAILED",
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
]);

function clubTransferErrorKey(code: string | undefined): string {
  return code && CLUB_TRANSFER_ERROR_CODES.has(code)
    ? `errors.${code}`
    : "errors.UNKNOWN";
}

interface TransferClubSheetProps {
  clubId: number;
  clubName: string;
  candidates: ClubTransferCandidate[];
  pending: PendingClubTransfer | null;
  onClose: () => void;
  onChanged: () => Promise<void>;
}

const inputClass =
  "h-11 rounded-arena-control border border-arena-border bg-arena-surface px-3 text-arena-body text-arena-text placeholder:text-arena-text-muted focus-visible:border-arena-primary/50 focus-visible:ring-1 focus-visible:ring-arena-primary/30 focus-visible:ring-offset-0";

const warningClass =
  "flex gap-2.5 rounded-arena-control border border-arena-warning/25 bg-arena-warning/5 px-3 py-2.5 text-arena-meta leading-5 text-arena-text-sec";

function PendingTransfer({
  pending,
  busy,
  errorMsg,
  onCancel,
}: {
  pending: PendingClubTransfer;
  busy: boolean;
  errorMsg: string | null;
  onCancel: () => void;
}) {
  const t = useTranslations("clubLifecycle.transfer");
  const format = useFormatter();
  return (
    <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-5">
      <div className="rounded-arena-card border border-arena-border bg-arena-surface p-4">
        <div className="flex items-start gap-3">
          <Clock
            size={18}
            className="mt-0.5 shrink-0 text-arena-highlight"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-arena-body font-bold text-arena-text">
              {pending.toName ?? pending.toEmail}
            </p>
            {pending.toName && pending.toEmail && (
              <p className="text-arena-meta text-arena-text-muted">
                {pending.toEmail}
              </p>
            )}
            <p className="mt-1 text-arena-meta text-arena-text-sec">
              {t("pending.expiresAt", {
                date: format.dateTime(new Date(pending.expiresAt), {
                  dateStyle: "long",
                }),
              })}
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="text-arena-meta font-medium text-arena-danger"
        >
          {errorMsg}
        </p>
      )}

      <Button
        loading={busy}
        type="button"
        variant="outline"
        disabled={busy}
        onClick={onCancel}
        className="press mt-auto h-11 gap-1.5 rounded-arena-control border-arena-danger/45 bg-arena-danger/10 text-arena-meta font-bold text-arena-danger hover:bg-arena-danger hover:text-arena-text"
      >
        {!busy && <X size={14} aria-hidden="true" />}
        {t("pending.cancel")}
      </Button>
    </div>
  );
}

function RecipientPicker({
  candidates,
  mode,
  selectedId,
  email,
  onMode,
  onSelect,
  onEmail,
}: {
  candidates: ClubTransferCandidate[];
  mode: RecipientMode;
  selectedId: string | null;
  email: string;
  onMode: (mode: RecipientMode) => void;
  onSelect: (userId: string) => void;
  onEmail: (email: string) => void;
}) {
  const t = useTranslations("clubLifecycle.transfer");
  const tRoles = useTranslations("arenaClubCalendar.roles");
  const emailFieldId = useId();
  return (
    <>
      <div className="grid grid-cols-2 gap-1.5 rounded-arena-control border border-arena-border bg-arena-surface p-1">
        <button
          type="button"
          aria-pressed={mode === "member"}
          onClick={() => onMode("member")}
          className={cn(
            "press flex min-h-11 px-1 py-1 wrap-anywhere items-center justify-center gap-1.5 rounded-arena-control text-arena-meta font-bold transition-colors",
            mode === "member"
              ? "bg-arena-surface-el text-arena-primary"
              : "text-arena-text-muted hover:text-arena-text",
          )}
        >
          <Users2 size={14} aria-hidden="true" />
          {t("modes.member")}
        </button>
        <button
          type="button"
          aria-pressed={mode === "email"}
          onClick={() => onMode("email")}
          className={cn(
            "press flex min-h-11 px-1 py-1 wrap-anywhere items-center justify-center gap-1.5 rounded-arena-control text-arena-meta font-bold transition-colors",
            mode === "email"
              ? "bg-arena-surface-el text-arena-primary"
              : "text-arena-text-muted hover:text-arena-text",
          )}
        >
          <Mail size={14} aria-hidden="true" />
          {t("modes.email")}
        </button>
      </div>

      {mode === "member" ? (
        candidates.length === 0 ? (
          <ArenaEmptyState
            icon={Users2}
            title={t("emptyCandidates.title")}
            description={t("emptyCandidates.description")}
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {candidates.map(candidate => {
              const selected = candidate.userId === selectedId;
              return (
                <li key={candidate.userId}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelect(candidate.userId)}
                    className={cn(
                      "press flex w-full items-center gap-3 rounded-arena-control border px-3 py-2.5 text-left transition-colors",
                      selected
                        ? "border-arena-primary/50 bg-arena-primary/10"
                        : "border-arena-border bg-arena-surface hover:bg-arena-surface-el/60",
                    )}
                  >
                    <JbAvatar
                      id={candidate.userId}
                      name={candidate.name}
                      image={candidate.image}
                      size={36}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-arena-body font-bold text-arena-text">
                        {candidate.name}
                      </p>
                      <p className="text-arena-label uppercase tracking-wide text-arena-text-muted">
                        {candidate.role === "admin" ||
                        candidate.role === "member"
                          ? tRoles(candidate.role)
                          : candidate.role}
                      </p>
                    </div>
                    {selected && (
                      <Check
                        size={16}
                        className="shrink-0 text-arena-primary"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )
      ) : (
        <div className="flex flex-col gap-2">
          <Label htmlFor={emailFieldId} className={staffLabelClass}>
            {t("emailLabel")}
          </Label>
          <Input
            id={emailFieldId}
            type="email"
            placeholder={t("emailPlaceholder")}
            value={email}
            onChange={e => onEmail(e.target.value)}
            className={inputClass}
          />
        </div>
      )}
    </>
  );
}

export function TransferClubSheet({
  clubId,
  clubName,
  candidates,
  pending,
  onClose,
  onChanged,
}: TransferClubSheetProps) {
  const t = useTranslations("clubLifecycle.transfer");
  const { toast } = useToast();

  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<RecipientMode>(
    candidates.length > 0 ? "member" : "email",
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    candidates[0]?.userId ?? null,
  );
  const [email, setEmail] = useState("");
  const [confirmName, setConfirmName] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const confirmFieldId = useId();

  const selectedCandidate =
    candidates.find(c => c.userId === selectedId) ?? null;

  const hasRecipient =
    mode === "member" ? Boolean(selectedCandidate) : looksLikeEmail(email);
  const canSubmit =
    !busy && hasRecipient && teamNameMatches(confirmName, clubName);

  async function handleSubmit() {
    if (!canSubmit) return;
    setBusy(true);
    setErrorMsg(null);

    try {
      const recipient = resolveRequestRecipient(mode, selectedCandidate, email);
      const res = await requestClubOwnershipTransfer({
        clubId,
        confirmClubName: confirmName,
        ...recipient.payload,
      });

      if (!res.success) {
        setErrorMsg(t(clubTransferErrorKey(res.error.code)));
        return;
      }

      toast.success(t("toast.requested", { recipient: recipient.label }));
      await onChanged();
      onClose();
    } catch {
      setErrorMsg(t(clubTransferErrorKey(undefined)));
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await cancelClubOwnershipTransfer({ clubId });
      if (!res.success) {
        setErrorMsg(t(clubTransferErrorKey(res.error.code)));
        return;
      }
      toast.success(t("toast.cancelled"));
      await onChanged();
      onClose();
    } catch {
      setErrorMsg(t(clubTransferErrorKey(undefined)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open
      onOpenChange={open => {
        if (!open && !busy) onClose();
      }}
    >
      <SheetContent
        className="flex w-full flex-col gap-0 border-arena-border bg-arena-bg-sec p-0 text-arena-text sm:max-w-md"
        side="right"
      >
        <SheetHeader className="border-b border-arena-border px-5 pt-5 pb-4 text-left">
          <SheetTitle className="flex items-center gap-2 text-arena-section font-bold text-arena-text">
            <ArrowLeftRight
              aria-hidden="true"
              className="text-arena-primary"
              size={18}
              strokeWidth={2.2}
            />
            {pending ? t("pending.title") : t("title")}
          </SheetTitle>
          <SheetDescription className="wrap-anywhere text-arena-meta text-arena-text-muted">
            {t("description", { club: clubName })}
          </SheetDescription>
        </SheetHeader>

        {pending ? (
          <PendingTransfer
            pending={pending}
            busy={busy}
            errorMsg={errorMsg}
            onCancel={handleCancel}
          />
        ) : (
          <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5">
            <RecipientPicker
              candidates={candidates}
              mode={mode}
              selectedId={selectedId}
              email={email}
              onMode={setMode}
              onSelect={setSelectedId}
              onEmail={setEmail}
            />

            <div className={warningClass}>
              <AlertTriangle
                size={16}
                className="mt-0.5 shrink-0 text-arena-warning"
                aria-hidden="true"
              />
              <span>{t("warning")}</span>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor={confirmFieldId} className={staffLabelClass}>
                {t("confirmLabel", { club: clubName })}
              </Label>
              <Input
                id={confirmFieldId}
                placeholder={clubName}
                value={confirmName}
                onChange={e => setConfirmName(e.target.value)}
                className={inputClass}
              />
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="text-arena-meta font-medium text-arena-danger"
              >
                {errorMsg}
              </p>
            )}

            <Button
              loading={busy}
              type="button"
              disabled={!canSubmit}
              onClick={handleSubmit}
              className="press mt-auto h-auto min-h-11 whitespace-normal wrap-anywhere gap-1.5 rounded-arena-control bg-arena-primary text-arena-body font-bold text-arena-on-primary hover:bg-arena-primary/90"
            >
              {!busy && <ArrowLeftRight size={15} aria-hidden="true" />}
              {t("submit")}
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

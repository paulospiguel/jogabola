"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownCircle,
  Banknote,
  Check,
  MoreVertical,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import {
  managerBlockParticipant,
  managerRemoveParticipant,
  managerUpdateParticipantStatus,
} from "@/actions/attendance.actions";
import { markPaymentManually } from "@/actions/payments/payments.actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Loader } from "@/components/ui/loader";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { PAYMENT_STATUS } from "@/constants/payments";
import type { Participant } from "@/hooks/use-event-attendance";
import { athleteProfileHref } from "@/lib/athlete-slug";
import { hasTeamHighlight } from "@/lib/attendance-sorting";
import { formatMoney } from "@/lib/money";
import {
  isReviewPaymentStatus,
  isSettledPaymentStatus,
  isTerminalPaymentStatus,
} from "@/lib/payment-status";
import { cn } from "@/lib/utils";
import type { PaymentStatus } from "@/types/payments";
import { JbAvatar } from "./avatar";
import { PaymentStatusBadge } from "./payment-status-badge";

type RowPosition = "first" | "middle" | "last" | "only";

interface ParticipantRowProps {
  participant: Participant;
  position: RowPosition;
  trailing?: ReactNode;
  showPayment?: boolean;
  currentUserId?: string;
  isManager?: boolean;
  eventId?: number;
  full?: boolean;
  currency?: string;
  canReceiveCash?: boolean;
  fine?: { amountCents: number; currency: string };
}

function isPaymentStatus(
  status: Participant["paymentStatus"],
): status is PaymentStatus {
  return (
    status === PAYMENT_STATUS.PENDING ||
    status === PAYMENT_STATUS.PAID ||
    status === PAYMENT_STATUS.PAID_UNVERIFIED ||
    status === PAYMENT_STATUS.REVIEW_REQUIRED ||
    status === PAYMENT_STATUS.APPROVED ||
    status === PAYMENT_STATUS.REJECTED ||
    status === PAYMENT_STATUS.REFUNDED ||
    status === PAYMENT_STATUS.CREDITED
  );
}

export function participantRowPosition(
  index: number,
  total: number,
): RowPosition {
  if (total <= 1) {
    return "only";
  }
  if (index === 0) {
    return "first";
  }
  if (index === total - 1) {
    return "last";
  }
  return "middle";
}

interface ManagerMenuProps {
  participant: ParticipantRowProps["participant"];
  loading: boolean;
  canEdit: boolean;
  canMarkCash: boolean;
  canBlock: boolean;
  full: boolean;
  onChange: (status: "confirmed" | "reserve" | "unavailable") => void;
  onCash: () => void;
  onRemove: () => void;
  onBlock: () => void;
}

function ManagerMenu({
  participant,
  loading,
  canEdit,
  canMarkCash,
  canBlock,
  full,
  onChange,
  onCash,
  onRemove,
  onBlock,
}: ManagerMenuProps) {
  const t = useTranslations("arenaEventDetail");
  const c = useTranslations("callups");
  const workflow = useTranslations("callupWorkflow");
  const hasPlace =
    participant.status === "confirmed" || participant.status === "reserve";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={loading}>
        <button
          type="button"
          aria-label={c("playerActions", { name: participant.name })}
          aria-busy={loading}
          className="press -mr-1.5 flex shrink-0 h-11 w-11 items-center justify-center rounded-full text-arena-text-muted transition-colors hover:bg-arena-surface-el focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-arena-primary/50 active:scale-95"
        >
          {loading ? <Loader /> : <MoreVertical size={16} aria-hidden="true" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-52 rounded-arena-control border-arena-border bg-arena-surface shadow-xl shadow-black/40"
      >
        {canEdit && participant.status !== ATTENDANCE_STATUS.CONFIRMED ? (
          <DropdownMenuItem
            disabled={full && participant.status === "reserve"}
            onClick={() => onChange("confirmed")}
            className="press min-h-11 gap-2.5 px-3 py-2.5 text-arena-body font-medium text-arena-text focus:bg-arena-surface-el focus:text-arena-primary"
          >
            <Check className="h-4 w-4 text-arena-success" />
            <span>
              {full && participant.status === "reserve"
                ? c("noVacancy")
                : workflow("willAttend")}
            </span>
          </DropdownMenuItem>
        ) : canEdit ? (
          <DropdownMenuItem
            onClick={() => onChange(ATTENDANCE_STATUS.RESERVE)}
            className="press min-h-11 gap-2.5 px-3 py-2.5 text-arena-body font-medium text-arena-text focus:bg-arena-surface-el focus:text-arena-info"
          >
            <ArrowDownCircle className="h-4 w-4 text-arena-info" />
            <span>{t("management.moveToReserve")}</span>
          </DropdownMenuItem>
        ) : null}
        {canEdit && participant.status !== "unavailable" && (
          <DropdownMenuItem
            onClick={() => onChange("unavailable")}
            className="press min-h-11 gap-2.5 px-3 py-2.5 text-arena-body"
          >
            <X className="h-4 w-4 text-arena-text-sec" />
            {workflow("willNotAttend")}
          </DropdownMenuItem>
        )}

        {canMarkCash && (
          <DropdownMenuItem
            onClick={() => onCash()}
            className="press min-h-11 gap-2.5 px-3 py-2.5 text-arena-body"
          >
            <Banknote className="h-4 w-4 text-arena-success" />
            {workflow("cashReceived")}
          </DropdownMenuItem>
        )}

        {canEdit && hasPlace && (
          <DropdownMenuItem
            onClick={() => onRemove()}
            className="press min-h-11 gap-2.5 px-3 py-2.5 text-arena-body font-medium text-arena-text focus:bg-arena-surface-el focus:text-arena-warning"
          >
            <Trash2 className="h-4 w-4 text-arena-warning" />
            <span>{t("management.revokePresence")}</span>
          </DropdownMenuItem>
        )}

        {canBlock && (
          <DropdownMenuItem
            onClick={() => onBlock()}
            className="press min-h-11 gap-2.5 px-3 py-2.5 text-arena-body font-medium text-arena-danger focus:bg-arena-danger/10 focus:text-arena-danger"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>{t("management.blockParticipant")}</span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  loading: boolean;
  onConfirm: () => void;
}

function CashDialog({
  open,
  onOpenChange,
  name,
  loading,
  onConfirm,
}: ConfirmDialogProps) {
  const t = useTranslations("arenaEventDetail");
  const workflow = useTranslations("callupWorkflow");
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="border-arena-border bg-arena-surface text-arena-text">
        <AlertDialogHeader>
          <AlertDialogTitle>{workflow("cashTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {workflow("cashDescription", { name })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="press min-h-11" disabled={loading}>
            {t("management.cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            className="press min-h-11"
            disabled={loading}
            onClick={onConfirm}
          >
            {workflow("cashReceived")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function BlockDialog({
  open,
  onOpenChange,
  name,
  penalty,
  loading,
  onConfirm,
}: ConfirmDialogProps & {
  penalty: NonNullable<ParticipantRowProps["fine"]>;
}) {
  const t = useTranslations("arenaEventDetail");
  const locale = useLocale();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="border-arena-border bg-arena-surface shadow-2xl">
        <AlertDialogHeader>
          <div className="mb-2 flex size-12 items-center justify-center rounded-arena-card border border-arena-danger/25 bg-arena-danger/10 text-arena-danger">
            <ShieldAlert size={24} strokeWidth={2} />
          </div>
          <AlertDialogTitle className="text-arena-text">
            {t("management.blockTitle")}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-arena-text-sec">
            {t("management.blockDescription", {
              name,
              amount: formatMoney(
                penalty.amountCents,
                penalty.currency,
                locale,
              ),
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            className="press border-arena-border bg-arena-surface-el text-arena-text-sec hover:bg-arena-surface hover:text-arena-text"
            disabled={loading}
          >
            {t("management.cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            className="press bg-arena-danger text-white hover:bg-arena-danger/90"
            disabled={loading}
            aria-busy={loading}
            onClick={onConfirm}
          >
            <ShieldAlert className="mr-2 h-4 w-4" />
            {t("management.blockConfirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ParticipantRow({
  participant,
  position,
  trailing,
  showPayment = false,
  currentUserId,
  isManager = false,
  eventId,
  full = false,
  currency = "EUR",
  canReceiveCash = false,
  fine,
}: ParticipantRowProps) {
  const t = useTranslations("arenaEventDetail");
  const tSquad = useTranslations("arenaSquad");
  const c = useTranslations("callups");
  const workflow = useTranslations("callupWorkflow");
  const router = useRouter();
  const locale = useLocale();
  const [failure, setFailure] = useState<"changeFailed" | "noVacancy">();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false);
  const [isBlockDialogOpen, setIsBlockDialogOpen] = useState(false);
  const [isCashDialogOpen, setIsCashDialogOpen] = useState(false);

  const paymentStatus = isPaymentStatus(participant.paymentStatus)
    ? participant.paymentStatus
    : null;
  const shouldShowPayment = showPayment && paymentStatus;

  // The icon alone does not say who still owes money.
  const paymentLabel = isSettledPaymentStatus(paymentStatus)
    ? workflow("paid")
    : isReviewPaymentStatus(paymentStatus)
      ? workflow("toReview")
      : isTerminalPaymentStatus(paymentStatus)
        ? null
        : workflow("toPay");

  const profileHref =
    String(participant.id).startsWith("guest-") ||
    participant.verified === false
      ? null
      : athleteProfileHref(participant);

  const canEdit = isManager && !!eventId;
  const canMarkCash =
    canReceiveCash &&
    showPayment &&
    participant.status === "confirmed" &&
    !String(participant.id).startsWith("guest-") &&
    !isTerminalPaymentStatus(paymentStatus);
  const penalty =
    canEdit &&
    participant.status === ATTENDANCE_STATUS.CONFIRMED &&
    participant.verified &&
    profileHref
      ? fine
      : undefined;

  async function change(
    action:
      | "confirmed"
      | "reserve"
      | "unavailable"
      | "remove"
      | "block"
      | "cash",
  ) {
    if (!eventId || loading || (action === "cash" ? !canMarkCash : !canEdit))
      return;
    const target = String(participant.id);
    setLoading(true);
    setFailure(undefined);
    try {
      const result =
        action === "remove"
          ? await managerRemoveParticipant(eventId, target, participant.status)
          : action === "cash"
            ? await markPaymentManually(eventId, target, "cash")
            : action === "block"
              ? await managerBlockParticipant(
                  eventId,
                  target,
                  penalty?.amountCents,
                )
              : await managerUpdateParticipantStatus(
                  eventId,
                  target,
                  action,
                  participant.status,
                );
      if (!result.success)
        setFailure(
          result.error === "EVENT_FULL" ? "noVacancy" : "changeFailed",
        );
      else router.refresh();
    } catch {
      setFailure("changeFailed");
    } finally {
      setIsBlockDialogOpen(false);
      setIsRemoveDialogOpen(false);
      setIsCashDialogOpen(false);
      setLoading(false);
      await queryClient.invalidateQueries({
        queryKey: ["event", eventId, "attendance"],
      });
    }
  }

  const managerActions =
    canEdit || canMarkCash ? (
      <ManagerMenu
        participant={participant}
        loading={loading}
        canEdit={canEdit}
        canMarkCash={canMarkCash}
        canBlock={Boolean(penalty)}
        full={full}
        onChange={action => void change(action)}
        onCash={() => setIsCashDialogOpen(true)}
        onRemove={() => setIsRemoveDialogOpen(true)}
        onBlock={() => setIsBlockDialogOpen(true)}
      />
    ) : null;

  const identity = (
    <>
      <JbAvatar
        id={participant.id}
        name={participant.name}
        image={participant.image}
        size={30}
        verified={participant.verified}
      />
      <span className="min-w-0 wrap-anywhere text-arena-body font-semibold">
        {participant.name}
        {participant.responseRecorder && (
          <span className="block text-arena-label font-medium text-arena-text-sec">
            {workflow("recordedBy", { name: participant.responseRecorder })}
          </span>
        )}
        {participant.waitlistPosition && (
          <span className="block text-arena-meta font-medium text-arena-text-sec">
            {workflow("waitlistPosition", {
              position: participant.waitlistPosition,
            })}
          </span>
        )}
      </span>
    </>
  );
  const identityClass = "flex min-h-11 min-w-0 flex-1 items-center gap-2";
  return (
    <>
      <div
        className={cn(
          "flex min-h-12 items-center gap-2 border-x border-b border-arena-border bg-arena-surface px-3 text-arena-text motion-safe:animate-in motion-safe:fade-in",
          (position === "first" || position === "only") &&
            "rounded-t-arena-control border-t",
          (position === "last" || position === "only") &&
            "rounded-b-arena-control",
          hasTeamHighlight(participant) && "border-l-2 border-l-arena-warning",
          loading && "opacity-70",
        )}
      >
        {profileHref ? (
          <Link
            href={profileHref}
            aria-label={`${tSquad("card.viewProfile")} ${participant.name}`}
            className={cn(identityClass, "press hover:text-arena-primary")}
          >
            {identity}
          </Link>
        ) : (
          <div className={identityClass}>{identity}</div>
        )}
        {shouldShowPayment && (
          <span className="flex flex-col items-end gap-1">
            <PaymentStatusBadge
              status={paymentStatus}
              method={
                participant.paymentMethod === "unselected"
                  ? undefined
                  : (participant.paymentMethod ?? undefined)
              }
              canViewRejected={participant.id === currentUserId}
            />
            {participant.paymentAmountCents != null && (
              <span className="text-arena-meta tabular-nums text-arena-text-sec">
                {paymentLabel && `${paymentLabel} · `}
                {formatMoney(participant.paymentAmountCents, currency, locale)}
              </span>
            )}
          </span>
        )}
        {trailing}
        {managerActions}
      </div>

      {failure && (
        <p role="alert" className="p-2 text-arena-body text-arena-text">
          {c(failure)}
        </p>
      )}
      {canMarkCash && (
        <CashDialog
          open={isCashDialogOpen}
          onOpenChange={setIsCashDialogOpen}
          name={participant.name}
          loading={loading}
          onConfirm={() => void change("cash")}
        />
      )}
      {/* Revoke Presence Dialog */}
      <AlertDialog
        open={isRemoveDialogOpen}
        onOpenChange={setIsRemoveDialogOpen}
      >
        <AlertDialogContent className="border-arena-border bg-arena-surface shadow-2xl">
          <AlertDialogHeader>
            <div className="mb-2 flex size-12 items-center justify-center rounded-arena-card border border-arena-warning/25 bg-arena-warning/10 text-arena-warning">
              <Trash2 size={24} strokeWidth={2} />
            </div>
            <AlertDialogTitle className="text-arena-text">
              {t("management.revokeTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-arena-text-sec">
              {t("management.revokeDescription", { name: participant.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              className="press border-arena-border bg-arena-surface-el text-arena-text-sec hover:bg-arena-surface hover:text-arena-text"
              disabled={loading}
            >
              {t("management.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              className="press bg-arena-warning text-arena-bg hover:bg-arena-warning/90"
              disabled={loading}
              aria-busy={loading}
              onClick={() => void change("remove")}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {t("management.revokeConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Block Participant Dialog */}
      {penalty && (
        <BlockDialog
          open={isBlockDialogOpen}
          onOpenChange={setIsBlockDialogOpen}
          name={participant.name}
          penalty={penalty}
          loading={loading}
          onConfirm={() => void change("block")}
        />
      )}
    </>
  );
}

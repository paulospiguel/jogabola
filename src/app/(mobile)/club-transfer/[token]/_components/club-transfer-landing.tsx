"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CircleCheck,
  CircleSlash,
  Clock,
  LogOut,
  X,
} from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import {
  acceptClubOwnershipTransfer,
  declineClubOwnershipTransfer,
} from "@/actions/club-transfer.actions";
import { Logo } from "@/components/logo";
import { Loader } from "@/components/ui/loader";
import { signOut } from "@/lib/auth-client";
import { canSwitchAccount, transferErrorKey } from "@/lib/transfer-ui";

export type ClubTransferLandingInitial =
  | {
      ok: true;
      transfer: {
        clubName: string;
        fromName: string;
        expiresAt: Date;
        status: string;
      };
    }
  | { ok: false; code: string };

type View =
  | { kind: "pending" }
  | { kind: "accepted"; clubId: number }
  | { kind: "declined" }
  | { kind: "status"; status: "accepted" | "cancelled" | "expired" }
  | { kind: "error"; code: string };

const normalizeCode = (code: string) =>
  code === "VALIDATION_ERROR" ? "TRANSFER_NOT_FOUND" : code;

function initialView(initial: ClubTransferLandingInitial): View {
  if (!initial.ok) return { kind: "error", code: normalizeCode(initial.code) };
  const { status } = initial.transfer;
  if (status === "pending") return { kind: "pending" };
  if (status === "accepted" || status === "cancelled" || status === "expired") {
    return { kind: "status", status };
  }
  return { kind: "error", code: "TRANSFER_NOT_FOUND" };
}

const primaryClass =
  "press btn-press inline-flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-arena-primary text-[15px] font-bold text-arena-bg transition-colors hover:bg-arena-primary/90 disabled:opacity-60";
const secondaryClass =
  "press btn-press inline-flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] border border-arena-border bg-arena-surface text-[15px] font-semibold text-arena-text-sec transition-colors hover:bg-arena-surface-el hover:text-arena-text disabled:opacity-60";

export function ClubTransferLanding({
  token,
  initial,
}: {
  token: string;
  initial: ClubTransferLandingInitial;
}) {
  const t = useTranslations("clubLifecycle.landing");
  const tErrors = useTranslations("teamTransfer");
  const format = useFormatter();
  const queryClient = useQueryClient();

  const [view, setView] = useState<View>(() => initialView(initial));
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);
  const transfer = initial.ok ? initial.transfer : null;

  async function handleAccept() {
    setBusy("accept");
    try {
      const res = await acceptClubOwnershipTransfer({ token });
      if (!res.success) {
        setView({ kind: "error", code: normalizeCode(res.error.code) });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["club-calendar"] });
      setView({ kind: "accepted", clubId: res.data.clubId });
    } finally {
      setBusy(null);
    }
  }

  async function handleDecline() {
    setBusy("decline");
    try {
      const res = await declineClubOwnershipTransfer({ token });
      if (!res.success) {
        setView({ kind: "error", code: normalizeCode(res.error.code) });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["club-lifecycle"] });
      setView({ kind: "declined" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-arena-bg px-4 py-12 font-body">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-[-10%] left-[-10%] h-[50%] w-[50%] rounded-full bg-arena-primary/5 blur-[120px]" />
        <div className="absolute right-[-10%] bottom-[-10%] h-[50%] w-[50%] rounded-full bg-arena-info/5 blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-arena-border bg-arena-bg-sec p-6 shadow-2xl">
        <div className="mb-6 flex justify-center">
          <Logo variant="white" size="small" href="/arena" />
        </div>

        {view.kind === "pending" && transfer && (
          <div className="flex flex-col gap-5 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-arena-primary/35 bg-arena-primary/15 text-arena-primary">
              <ArrowLeftRight size={24} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-arena-text">
                {t("pendingTitle", { club: transfer.clubName })}
              </h1>
              <p className="mt-2 text-sm text-arena-text-sec">
                {t("pendingBody", {
                  from: transfer.fromName,
                  club: transfer.clubName,
                })}
              </p>
            </div>
            <p className="inline-flex items-center justify-center gap-1.5 text-xs text-arena-text-muted">
              <Clock size={12} aria-hidden="true" />
              {t("expiresAt", {
                date: format.dateTime(new Date(transfer.expiresAt), {
                  dateStyle: "long",
                }),
              })}
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                aria-busy={busy === "accept"}
                type="button"
                disabled={busy !== null}
                onClick={handleAccept}
                className={primaryClass}
              >
                {busy === "accept" ? (
                  <Loader className="size-5" />
                ) : (
                  <Check size={18} aria-hidden="true" />
                )}
                {t("accept")}
              </button>
              <button
                aria-busy={busy === "decline"}
                type="button"
                disabled={busy !== null}
                onClick={handleDecline}
                className={secondaryClass}
              >
                {busy === "decline" ? (
                  <Loader className="size-5" />
                ) : (
                  <X size={18} aria-hidden="true" />
                )}
                {t("decline")}
              </button>
            </div>
          </div>
        )}

        {view.kind === "accepted" && (
          <div className="flex flex-col items-center gap-4 text-center">
            <CircleCheck
              size={44}
              className="text-arena-primary"
              aria-hidden="true"
            />
            <h1 className="text-xl font-extrabold text-arena-text">
              {t("acceptedTitle")}
            </h1>
            <p className="text-sm text-arena-text-sec">
              {t("acceptedBody", { club: transfer?.clubName ?? "" })}
            </p>
            <Link
              href={`/arena/club/${view.clubId}/settings`}
              className={primaryClass}
            >
              {t("openClub")}
            </Link>
          </div>
        )}

        {view.kind === "declined" && (
          <div className="flex flex-col items-center gap-4 text-center">
            <CircleSlash
              size={44}
              className="text-arena-text-muted"
              aria-hidden="true"
            />
            <h1 className="text-xl font-extrabold text-arena-text">
              {t("declinedTitle")}
            </h1>
            <p className="text-sm text-arena-text-sec">{t("declinedBody")}</p>
            <Link href="/arena" className={secondaryClass}>
              {t("backArena")}
            </Link>
          </div>
        )}

        {view.kind === "status" && (
          <div className="flex flex-col items-center gap-4 text-center">
            <Clock
              size={40}
              className="text-arena-warning"
              aria-hidden="true"
            />
            <h1 className="text-lg font-extrabold text-arena-text">
              {t(`statuses.${view.status}`)}
            </h1>
            <Link href="/arena" className={secondaryClass}>
              {t("backArena")}
            </Link>
          </div>
        )}

        {view.kind === "error" && (
          <div className="flex flex-col items-center gap-4 text-center">
            <AlertTriangle
              size={40}
              className="text-arena-danger"
              aria-hidden="true"
            />
            <h1 className="text-lg font-extrabold text-arena-text">
              {t("errorTitle")}
            </h1>
            <p className="text-sm text-arena-text-sec">
              {tErrors(transferErrorKey(view.code))}
            </p>
            {canSwitchAccount(view.code) && (
              <button
                type="button"
                disabled={isSwitching}
                aria-busy={isSwitching}
                onClick={async () => {
                  setIsSwitching(true);
                  try {
                    await signOut();
                    window.location.href = `/auth?next=${encodeURIComponent(`/club-transfer/${token}`)}`;
                  } catch {
                    setIsSwitching(false);
                  }
                }}
                className={secondaryClass}
              >
                {isSwitching ? (
                  <Loader />
                ) : (
                  <LogOut size={16} aria-hidden="true" />
                )}
                {t("switchAccount")}
              </button>
            )}
            <Link href="/arena" className={secondaryClass}>
              {t("backArena")}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

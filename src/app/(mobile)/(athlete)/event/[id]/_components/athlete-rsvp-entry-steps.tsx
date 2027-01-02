"use client";

import { ArrowRight, LogIn, User } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { eventAuthHref } from "../_utils/event-auth-href";
import { SubmitBtn } from "./athlete-rsvp-fields";

interface GuestIdentity {
  name: string;
  email: string;
}

interface WelcomeBackStepProps {
  guest: GuestIdentity;
  loading: boolean;
  onConfirm: () => void;
  onNotMe: () => void;
}

export function WelcomeBackStep({
  guest,
  loading,
  onConfirm,
  onNotMe,
}: WelcomeBackStepProps) {
  const t = useTranslations("athleteRsvp");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4 rounded-[16px] border border-arena-primary/20 bg-arena-primary/5 p-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-arena-primary/10 text-arena-primary ring-1 ring-arena-primary/20">
          <User size={24} strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div>
          <p className="text-[15px] font-bold text-arena-text">
            {t("welcomeBackGreeting", { name: guest.name })}
          </p>
          <p className="text-[12px] text-arena-text-muted">{guest.email}</p>
        </div>
      </div>

      <p className="text-center text-[13px] text-arena-text-muted px-2">
        {t("welcomeBackPrompt")}
      </p>

      <SubmitBtn loading={loading} onClick={onConfirm}>
        {t("confirmWithEmail")} <ArrowRight size={16} />
      </SubmitBtn>

      <button
        type="button"
        onClick={onNotMe}
        className="text-center text-[12px] font-medium text-arena-text-muted hover:text-arena-text transition-colors"
      >
        {t("notMe")}
      </button>
    </div>
  );
}

interface ChooseStepProps {
  eventId: number;
  eventSlug?: string | null;
  onGuest: () => void;
  onLogin: () => void;
}

export function ChooseStep({
  eventId,
  eventSlug,
  onGuest,
  onLogin,
}: ChooseStepProps) {
  const t = useTranslations("athleteRsvp");

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-arena-text-sec">{t("choosePrompt")}</p>

      <button
        type="button"
        onClick={onLogin}
        className="group press flex items-center gap-3 wrap-anywhere rounded-[14px] border border-arena-border bg-arena-surface p-3 text-left transition-colors hover:border-arena-primary/40 hover:bg-arena-primary/5"
      >
        <div className="flex size-10 shrink-0 items-center justify-center rounded-[11px] border border-arena-primary/30 bg-arena-primary/10 text-arena-primary">
          <LogIn size={20} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold leading-tight text-arena-text">
            {t("hasAccountOption")}
          </p>
          <p className="mt-1 text-sm leading-snug text-arena-text-sec">
            {t("hasAccountHint")}
          </p>
        </div>
        <ArrowRight
          size={16}
          className="text-arena-text-muted transition-transform group-hover:translate-x-0.5"
        />
      </button>

      <button
        type="button"
        onClick={onGuest}
        className="group press flex items-center gap-3 wrap-anywhere rounded-[14px] border border-arena-border bg-arena-surface p-3 text-left transition-colors hover:border-arena-info/40 hover:bg-arena-info/5"
      >
        <div className="flex size-10 shrink-0 items-center justify-center rounded-[11px] border border-arena-info/30 bg-arena-info/10 text-arena-info">
          <User size={20} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold leading-tight text-arena-text">
            {t("continueAsGuest")}
          </p>
          <p className="mt-1 text-sm leading-snug text-arena-text-sec">
            {t("guestEmailHint")}
          </p>
        </div>
        <ArrowRight
          size={16}
          className="text-arena-text-muted transition-transform group-hover:translate-x-0.5"
        />
      </button>

      <p className="wrap-anywhere text-center text-sm text-arena-text-sec">
        {t("noAccountPrefix")}{" "}
        <Link
          href={eventAuthHref({ eventId, eventSlug, mode: "register" })}
          className="press inline-flex min-h-11 items-center font-semibold text-arena-primary underline underline-offset-2"
        >
          {t("createNow")}
        </Link>{" "}
        {t("freeSuffix")}
      </p>
    </div>
  );
}

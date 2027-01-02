"use client";

import { ArrowRight, Check, User } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  BackButton,
  EmailInput,
  OtpField,
  ResendTimer,
  SubmitBtn,
} from "./athlete-rsvp-fields";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface GuestInfoStepProps {
  emailOnly?: boolean;
  guestName: string;
  guestEmail: string;
  loading: boolean;
  onNameChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onBack: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function GuestInfoStep({
  emailOnly = false,
  guestName,
  guestEmail,
  loading,
  onNameChange,
  onEmailChange,
  onBack,
  onSubmit,
}: GuestInfoStepProps) {
  const t = useTranslations("athleteRsvp");
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = guestName.trim();
    const trimmedEmail = guestEmail.trim();

    const nextNameError =
      emailOnly || trimmedName ? null : t("validation.nameRequired");
    const nextEmailError = !trimmedEmail
      ? t("validation.emailRequired")
      : EMAIL_PATTERN.test(trimmedEmail)
        ? null
        : t("validation.emailInvalid");

    setNameError(nextNameError);
    setEmailError(nextEmailError);

    if (nextNameError || nextEmailError) return;
    onSubmit(e);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <BackButton label={t("back")} onClick={onBack} />
      <p className="text-[13px] text-arena-text-muted">
        {t(emailOnly ? "guestManageHint" : "noAccount")}
      </p>

      {!emailOnly && (
        <div className="flex flex-col gap-1.5">
          <InputGroup
            className={`h-[50px] rounded-[12px] ${nameError ? "border-arena-danger" : "border-arena-border"}`}
          >
            <InputGroupInput
              type="text"
              value={guestName}
              onChange={e => {
                onNameChange(e.target.value);
                if (nameError) setNameError(null);
              }}
              placeholder={t("namePlaceholder")}
              aria-invalid={Boolean(nameError) || undefined}
              aria-describedby={nameError ? "guest-name-error" : undefined}
              autoComplete="name"
            />
            <InputGroupAddon>
              <User size={17} strokeWidth={1.75} aria-hidden="true" />
            </InputGroupAddon>
          </InputGroup>
          {nameError && (
            <p
              id="guest-name-error"
              role="alert"
              className="text-[12px] font-medium text-arena-danger"
            >
              {nameError}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <EmailInput
          value={guestEmail}
          onChange={value => {
            onEmailChange(value);
            if (emailError) setEmailError(null);
          }}
          invalid={Boolean(emailError)}
          ariaDescribedBy={emailError ? "guest-email-error" : undefined}
        />
        {emailError && (
          <p
            id="guest-email-error"
            role="alert"
            className="text-[12px] font-medium text-arena-danger"
          >
            {emailError}
          </p>
        )}
      </div>

      <SubmitBtn loading={loading}>
        {t("receivePin")} <ArrowRight size={16} />
      </SubmitBtn>

      <p className="text-center text-[10px] text-arena-text-muted">
        {t("terms.prefix")}{" "}
        <Link
          href="/terms"
          className="underline hover:text-arena-text transition-colors"
        >
          {t("terms.terms")}
        </Link>{" "}
        {t("terms.and")}{" "}
        <Link
          href="/privacy"
          className="underline hover:text-arena-text transition-colors"
        >
          {t("terms.privacy")}
        </Link>
        .
      </p>
    </form>
  );
}

interface GuestOtpStepProps {
  manageGuest?: boolean;
  guestEmail: string;
  guestOtp: string;
  loading: boolean;
  onOtpChange: (v: string) => void;
  onBack: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onResend: () => Promise<void>;
}

export function GuestOtpStep({
  manageGuest = false,
  guestEmail,
  guestOtp,
  loading,
  onOtpChange,
  onBack,
  onSubmit,
  onResend,
}: GuestOtpStepProps) {
  const t = useTranslations("athleteRsvp");
  const [otpError, setOtpError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(guestOtp.trim())) {
      setOtpError(t("validation.otpIncomplete"));
      return;
    }
    setOtpError(null);
    onSubmit(e);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <BackButton label={t("back")} onClick={onBack} />
      <p className="text-[13px] text-arena-text-muted">
        {t("guestCodeSentTo")}{" "}
        <span className="font-semibold text-arena-text-sec">{guestEmail}</span>
      </p>
      <div className="flex flex-col gap-1.5">
        <OtpField
          value={guestOtp}
          onChange={value => {
            onOtpChange(value);
            if (otpError) setOtpError(null);
          }}
        />
        {otpError && (
          <p
            id="guest-otp-error"
            role="alert"
            className="text-center text-[12px] font-medium text-arena-danger"
          >
            {otpError}
          </p>
        )}
      </div>
      <SubmitBtn loading={loading}>
        <Check size={18} strokeWidth={2} aria-hidden="true" />
        {t(manageGuest ? "guestManageContinue" : "confirmPresence")}
      </SubmitBtn>
      <ResendTimer
        loading={loading}
        resendCodeLabel={t("resendCode")}
        resendInLabel={seconds => t("resendIn", { seconds })}
        onResend={onResend}
      />
    </form>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { confirmUserAttendance } from "@/actions/attendance.actions";
import { requestAuthSignInOTP } from "@/actions/auth-otp.actions";
import { requestGuestOTP, verifyGuestOTP } from "@/actions/guest-rsvp.actions";
import { createPayment } from "@/actions/payments/payments.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { useGuestSession } from "@/hooks/use-guest-session";
import { usePublicTeamPaymentSettings } from "@/hooks/use-team-payment-settings";
import { signIn } from "@/lib/auth-client";
import type { PaymentMethod } from "@/types/payments";
import {
  getAttendanceErrorMessage,
  getGuestOtpErrorMessage,
} from "../_utils/athlete-rsvp-errors";
import { buildRsvpPaymentConfig } from "../_utils/athlete-rsvp-payment";
import { ChooseStep, WelcomeBackStep } from "./athlete-rsvp-entry-steps";
import { GuestInfoStep, GuestOtpStep } from "./athlete-rsvp-guest-steps";
import { LoginEmailStep, LoginOtpStep } from "./athlete-rsvp-login-steps";
import { RsvpPaymentStep } from "./athlete-rsvp-payment-step";
import { RsvpSuccessStep } from "./athlete-rsvp-success-step";

type Step =
  | "choose"
  | "login-email"
  | "login-otp"
  | "guest-info"
  | "guest-otp"
  | "payment"
  | "success"
  | "welcome-back";

interface AthleteRsvpSheetProps {
  event: {
    id: number;
    slug: string | null;
    teamId: number;
    priceCents: number;
    currency: string;
    paymentRequired: boolean | null;
    rosterPriorityHours: number;
  };
  reservation?: { id: number; token?: string };
  onClose: () => void;
  onEnded: () => void;
  onSuccess: (
    status: string,
    reservationId?: number,
    token?: string,
    protectedPaymentStatus?: string,
  ) => void;
}

export function AthleteRsvpSheet({
  event,
  reservation,
  onClose,
  onEnded,
  onSuccess,
}: AthleteRsvpSheetProps) {
  const { id: eventId, slug: eventSlug } = event;
  const guestAccessToken = reservation?.token;
  const reservationId = reservation?.id;
  const t = useTranslations("athleteRsvp");
  const router = useRouter();
  const { guest, saveGuest, isLoaded } = useGuestSession();

  const [step, setStep] = useState<Step>(reservation ? "payment" : "choose");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestOtp, setGuestOtp] = useState("");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginOtp, setLoginOtp] = useState("");

  const { settings } = usePublicTeamPaymentSettings(event.teamId);

  useEffect(() => {
    if (reservation) {
      setStep("payment");
    } else if (isLoaded && guest) {
      setGuestName(guest.name);
      setGuestEmail(guest.email);
      setStep("welcome-back");
    }
  }, [reservation, guest, isLoaded]);

  function clearError() {
    setError("");
  }

  function getLoginOtpErrorMessage(
    result: { error?: string; errorCode?: string; retryAfterSeconds?: number },
    fallback: string,
  ) {
    if (result.errorCode === "OTP_COOLDOWN") {
      return result.retryAfterSeconds
        ? t("resendIn", { seconds: result.retryAfterSeconds })
        : t("errors.otpCooldown");
    }
    if (
      result.errorCode === "OTP_LOCKED" ||
      result.errorCode === "RATE_LIMITED"
    ) {
      return t("errors.otpLocked");
    }
    return getGuestOtpErrorMessage(t, result, fallback);
  }

  async function handleGuestSendOTP(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (
      !guestName.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())
    ) {
      setError(t("fillNameEmail"));
      return;
    }
    setLoading(true);
    clearError();
    const res = await requestGuestOTP(
      eventId,
      guestName.trim(),
      guestEmail.trim(),
    ).catch(() => null);
    setLoading(false);
    if (!res) return setError(t("errors.sendCode"));
    if (res.error === "EVENT_ENDED") return onEnded();
    if (res.success) {
      setStep("guest-otp");
    } else {
      setError(
        getGuestOtpErrorMessage(
          t,
          res,
          t("errors.sendCode"),
          event?.rosterPriorityHours,
        ),
      );
    }
  }

  async function handleGuestVerifyOTP(e: React.FormEvent) {
    e.preventDefault();
    if (guestOtp.length < 6) {
      setError(t("enterCode"));
      return;
    }
    setLoading(true);
    clearError();
    const res = await verifyGuestOTP(
      eventId,
      guestEmail,
      guestOtp,
      guestName,
    ).catch(() => null);
    setLoading(false);
    if (!res) return setError(t("errors.confirmAttendance"));
    if (res.error === "EVENT_ENDED") return onEnded();
    if (res.success && res.status) {
      if (res.guestData) saveGuest(res.guestData);
      onSuccess(
        res.status,
        res.reservationId,
        res.guestAccessToken,
        res.protectedPaymentStatus,
      );
    } else {
      setError(getGuestOtpErrorMessage(t, res, t("invalidCode")));
    }
  }

  async function handleLoginSendOTP(e: React.FormEvent) {
    e.preventDefault();
    if (!loginEmail.trim()) {
      setError(t("enterEmail"));
      return;
    }
    setLoading(true);
    clearError();
    const result = await requestAuthSignInOTP(loginEmail).catch(() => null);
    if (!result) {
      setLoading(false);
      return setError(t("errors.sendCode"));
    }
    setLoading(false);
    if (!result.success) {
      setError(getLoginOtpErrorMessage(result, t("errors.sendCode")));
    } else {
      setStep("login-otp");
    }
  }

  async function handleLoginVerifyOTP(e: React.FormEvent) {
    e.preventDefault();
    if (loginOtp.length < 6) {
      setError(t("enterCode"));
      return;
    }
    setLoading(true);
    clearError();
    const name =
      loginEmail
        .split("@")[0]
        ?.replace(/[._-]+/g, " ")
        .trim() || t("defaultName");
    const result = await signIn
      .emailOtp({
        email: loginEmail,
        otp: loginOtp,
        name,
      })
      .catch(() => null);
    if (!result || result.error) {
      setError(t("invalidCode"));
      setLoading(false);
      return;
    }
    const confirm = await confirmUserAttendance(eventId).catch(() => null);
    router.refresh();
    setLoading(false);
    if (!confirm) return setError(t("errors.sessionCreatedAttendanceFailed"));
    if (confirm.error === "EVENT_ENDED") return onEnded();
    if (confirm.success) {
      onSuccess(
        confirm.status,
        confirm.reservationId,
        undefined,
        confirm.protectedPaymentStatus,
      );
    } else {
      setError(
        getAttendanceErrorMessage(
          t,
          confirm.error,
          t("errors.sessionCreatedAttendanceFailed"),
          event?.rosterPriorityHours,
        ),
      );
    }
  }

  async function handlePaymentIntent(method: PaymentMethod) {
    if (!reservationId || !event) return;
    const res = await createPayment({
      matchReservationId: reservationId,
      method,
      guestAccessToken,
    }).catch(() => null);
    if (res?.success && res.data) {
      const tokenQuery = guestAccessToken
        ? `?guestAccessToken=${encodeURIComponent(guestAccessToken)}`
        : "";
      router.push(
        `/event/${eventSlug || eventId}/payment/result/${res.data.id}${tokenQuery}`,
      );
      return res.data;
    } else {
      setError(t("errors.processPayment"));
    }
  }

  const TITLES: Record<Step, string> = {
    choose: t("titles.choose"),
    "login-email": t("titles.loginEmail"),
    "login-otp": t("titles.loginOtp"),
    "guest-info": t("titles.guestInfo"),
    "guest-otp": t("titles.guestOtp"),
    payment: t("titles.payment"),
    success: t("titles.success"),
    "welcome-back": t("titles.welcomeBack"),
  };

  const paymentConfig = buildRsvpPaymentConfig({
    cashAllowed: !event?.paymentRequired,
    cashInstructions: t("cashInstructions"),
    settings,
  });

  return (
    <BottomSheet title={TITLES[step]} onClose={onClose}>
      <div className="flex flex-col p-5">
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-arena-danger/10 p-3 text-sm text-arena-danger"
          >
            {error}
          </div>
        )}

        {step === "welcome-back" && guest && (
          <WelcomeBackStep
            guest={guest}
            loading={loading}
            onConfirm={() => handleGuestSendOTP()}
            onNotMe={() => {
              setStep("choose");
              setGuestName("");
              setGuestEmail("");
            }}
          />
        )}

        {step === "choose" && (
          <ChooseStep
            eventId={eventId}
            eventSlug={eventSlug}
            onGuest={() => {
              clearError();
              setStep("guest-info");
            }}
            onLogin={() => {
              clearError();
              setStep("login-email");
            }}
          />
        )}

        {step === "login-email" && (
          <LoginEmailStep
            loading={loading}
            loginEmail={loginEmail}
            onBack={() => {
              clearError();
              setStep("choose");
            }}
            onLoginEmailChange={setLoginEmail}
            onSubmit={handleLoginSendOTP}
          />
        )}

        {step === "login-otp" && (
          <LoginOtpStep
            loading={loading}
            loginEmail={loginEmail}
            loginOtp={loginOtp}
            onBack={() => {
              clearError();
              setStep("login-email");
            }}
            onLoginOtpChange={setLoginOtp}
            onResend={async () => {
              clearError();
              const result = await requestAuthSignInOTP(loginEmail).catch(
                () => null,
              );
              if (!result) {
                setLoading(false);
                return setError(t("errors.sendCode"));
              }
              if (!result.success)
                setError(getLoginOtpErrorMessage(result, t("errors.resend")));
            }}
            onSubmit={handleLoginVerifyOTP}
          />
        )}

        {step === "guest-info" && (
          <GuestInfoStep
            guestName={guestName}
            guestEmail={guestEmail}
            loading={loading}
            onNameChange={setGuestName}
            onEmailChange={setGuestEmail}
            onBack={() => {
              clearError();
              setStep("choose");
            }}
            onSubmit={handleGuestSendOTP}
          />
        )}

        {step === "guest-otp" && (
          <GuestOtpStep
            guestEmail={guestEmail}
            guestOtp={guestOtp}
            loading={loading}
            onOtpChange={setGuestOtp}
            onBack={() => {
              clearError();
              setStep("guest-info");
            }}
            onSubmit={handleGuestVerifyOTP}
            onResend={async () => {
              clearError();
              const res = await requestGuestOTP(
                eventId,
                guestName.trim(),
                guestEmail.trim(),
              ).catch(() => null);
              if (!res) return setError(t("errors.resendPin"));
              if (res.error === "EVENT_ENDED") return onEnded();
              if (!res.success)
                setError(
                  getGuestOtpErrorMessage(t, res, t("errors.resendPin")),
                );
            }}
          />
        )}

        {step === "payment" && reservationId && (
          <RsvpPaymentStep
            amountCents={event.priceCents}
            currency={event.currency}
            paymentConfig={paymentConfig}
            onCashIntent={async () =>
              Boolean(await handlePaymentIntent("cash"))
            }
            onMbwayProof={async () =>
              Boolean(await handlePaymentIntent("mbway"))
            }
            onTransferProof={async () =>
              Boolean(await handlePaymentIntent("transfer"))
            }
            onPayLater={() => setStep("success")}
          />
        )}

        {step === "success" && (
          <RsvpSuccessStep
            eventSlug={eventSlug}
            eventId={eventId}
            guestName={guestName}
            guestEmail={guestEmail}
            loginEmail={loginEmail}
            onClose={onClose}
          />
        )}
      </div>
    </BottomSheet>
  );
}

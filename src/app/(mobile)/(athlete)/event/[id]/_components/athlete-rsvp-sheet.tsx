"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { confirmUserAttendance } from "@/actions/attendance.actions";
import { requestAuthSignInOTP } from "@/actions/auth-otp.actions";
import { requestGuestOTP, verifyGuestOTP } from "@/actions/guest-rsvp.actions";
import { createPayment } from "@/actions/payments/payments.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { LoadingStatus } from "@/components/ui/page-loader";
import { useEventPaymentSettings } from "@/hooks/use-team-payment-settings";
import { signIn } from "@/lib/auth-client";
import type { PaymentMethod } from "@/types/payments";
import {
  getAttendanceErrorMessage,
  getGuestOtpErrorMessage,
} from "../_utils/athlete-rsvp-errors";
import { buildRsvpPaymentConfig } from "../_utils/athlete-rsvp-payment";
import { ChooseStep } from "./athlete-rsvp-entry-steps";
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
  | "success";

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
  reservation?: { id: number };
  manageGuest?: boolean;
  onClose: () => void;
  onEnded: () => void;
  onSuccess: (
    status: string,
    reservationId?: number,
    protectedPaymentStatus?: string,
  ) => void;
}

function PaymentStage({
  event,
  reservationId,
  onIntent,
  onPayLater,
}: {
  event: AthleteRsvpSheetProps["event"];
  reservationId?: number;
  onIntent: (method: PaymentMethod) => Promise<boolean>;
  onPayLater: () => void;
}) {
  const t = useTranslations("athleteRsvp");
  const { settings, isLoading } = useEventPaymentSettings(reservationId);
  if (isLoading) return <LoadingStatus />;
  if (!reservationId) return null;
  return (
    <RsvpPaymentStep
      amountCents={event.priceCents}
      currency={event.currency}
      paymentConfig={buildRsvpPaymentConfig({
        cashAllowed: !event.paymentRequired,
        cashInstructions: t("cashInstructions"),
        settings,
      })}
      onCashIntent={() => onIntent("cash")}
      onMbwayProof={() => onIntent("mbway")}
      onTransferProof={() => onIntent("transfer")}
      onPayLater={onPayLater}
    />
  );
}

export function AthleteRsvpSheet({
  event,
  reservation,
  manageGuest = false,
  onClose,
  onEnded,
  onSuccess,
}: AthleteRsvpSheetProps) {
  const { id: eventId, slug: eventSlug } = event;
  const reservationId = reservation?.id;
  const t = useTranslations("athleteRsvp");
  const router = useRouter();

  const [step, setStep] = useState<Step>(
    reservation ? "payment" : manageGuest ? "guest-info" : "choose",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestOtp, setGuestOtp] = useState("");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginOtp, setLoginOtp] = useState("");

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

  // The first request and every resend need the same event key.
  function requestPin() {
    return requestGuestOTP(
      eventId,
      guestName.trim() || t("defaultName"),
      guestEmail.trim(),
      eventSlug ?? undefined,
      manageGuest,
    ).catch(() => null);
  }

  async function handleGuestSendOTP(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (
      (!manageGuest && !guestName.trim()) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())
    ) {
      setError(t("fillNameEmail"));
      return;
    }
    setLoading(true);
    clearError();
    const res = await requestPin();
    setLoading(false);
    if (!res) return setError(t("errors.sendCode"));
    if (!res.success && res.error === "EVENT_ENDED") return onEnded();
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
      guestName.trim() || t("defaultName"),
      eventSlug ?? undefined,
      manageGuest,
    ).catch(() => null);
    setLoading(false);
    if (!res) return setError(t("errors.confirmAttendance"));
    if (!res.success && res.error === "EVENT_ENDED") return onEnded();
    if (res.success) {
      if (manageGuest) {
        onClose();
        router.refresh();
      } else if (res.status) {
        if (res.status === "confirmed" && event.priceCents > 0)
          setStep("payment");
        onSuccess(res.status, res.reservationId, res.protectedPaymentStatus);
      }
    } else {
      setError(
        res.error === "GUEST_RESERVATION_NOT_FOUND"
          ? t("guestManageNotFound")
          : getGuestOtpErrorMessage(t, res, t("invalidCode")),
      );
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
    const confirm = await confirmUserAttendance(eventId, {
      shareToken: eventSlug ?? undefined,
    }).catch(() => null);
    router.refresh();
    setLoading(false);
    if (!confirm) return setError(t("errors.sessionCreatedAttendanceFailed"));
    if (!confirm.success && confirm.error === "EVENT_ENDED") return onEnded();
    if (confirm.success) {
      if (confirm.status === "confirmed" && event.priceCents > 0)
        setStep("payment");
      onSuccess(
        confirm.status,
        confirm.reservationId,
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
      declared: method === "mbway" || method === "transfer",
    }).catch(() => null);
    if (res?.success && res.data) {
      router.push(
        `/event/${eventSlug || eventId}/payment/result/${res.data.id}`,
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
    "guest-info": manageGuest ? t("guestManage") : t("titles.guestInfo"),
    "guest-otp": t("titles.guestOtp"),
    payment: t("titles.payment"),
    success: t("titles.success"),
  };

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
            emailOnly={manageGuest}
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
            manageGuest={manageGuest}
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
              const res = await requestPin();
              if (!res) return setError(t("errors.resendPin"));
              if (!res.success && res.error === "EVENT_ENDED") return onEnded();
              if (!res.success)
                setError(
                  getGuestOtpErrorMessage(t, res, t("errors.resendPin")),
                );
            }}
          />
        )}

        {step === "payment" && (
          <PaymentStage
            event={event}
            reservationId={reservationId}
            onIntent={async method =>
              Boolean(await handlePaymentIntent(method))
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

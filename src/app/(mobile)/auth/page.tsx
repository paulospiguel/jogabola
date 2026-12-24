"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Fingerprint } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { requestAuthSignInOTP } from "@/actions/auth-otp.actions";
import { GoogleIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Loader } from "@/components/ui/loader";
import { PageLoader } from "@/components/ui/page-loader";
import { APP } from "@/constants/app";
import { useToast } from "@/hooks/use-toast-custom";
import { signIn, useSession } from "@/lib/auth-client";
import { getSafeRedirectPath, redirectDestination } from "@/lib/safe-redirect";
import { useAnalytics, useAnalyticsConsent } from "@/providers/analytics";
import { AppVersion } from "./_components/app-version";

type AuthStep = "email" | "code";

const EMAIL_ERROR_CODES = new Set([
  "RESEND_API_KEY_MISSING",
  "RESEND_API_KEY_INVALID",
  "RESEND_FROM_INVALID",
  "RESEND_DOMAIN_NOT_VERIFIED",
  "RESEND_DEV_DOMAIN_RESTRICTED",
  "EMAIL_SEND_FAILED",
]);

function defaultNameFromEmail(email: string, fallback: string) {
  const name = email
    .split("@")[0]
    ?.replace(/[._-]+/g, " ")
    .trim();
  return name || fallback;
}

function getAuthOtpErrorMessage(
  t: ReturnType<typeof useTranslations>,
  translation: ReturnType<typeof useTranslations>,
  result: { error?: string; errorCode?: string; retryAfterSeconds?: number },
  fallback: string,
) {
  if (result.errorCode && EMAIL_ERROR_CODES.has(result.errorCode)) {
    return t("messages.email.EMAIL_SEND_FAILED");
  }

  if (result.errorCode === "OTP_COOLDOWN" && result.retryAfterSeconds) {
    return translation("athleteRsvp.resendIn", {
      seconds: result.retryAfterSeconds,
    });
  }

  if (result.errorCode === "OTP_LOCKED") {
    return translation("athleteRsvp.errors.otpLocked");
  }

  if (result.errorCode === "RATE_LIMITED") {
    return result.retryAfterSeconds
      ? t("messages.rateLimited", { seconds: result.retryAfterSeconds })
      : t("messages.rateLimitedGeneric");
  }

  return result.error || fallback;
}

function LoginPageContent() {
  const t = useTranslations("authPage");
  const translation = useTranslations();

  const router = useRouter();
  const searchParams = useSearchParams();
  const { data } = useSession();
  const { toast } = useToast();
  const { logEvent } = useAnalytics();
  const analyticsAllowed = useAnalyticsConsent();
  // `next` is the canonical param; `callbackURL` is kept for older links.
  const callbackURL = getSafeRedirectPath(
    searchParams.get("next") ?? searchParams.get("callbackURL"),
  );
  const isRegisterMode = searchParams.get("mode") === "register";

  const [step, setStep] = useState<AuthStep>("email");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [socialLoading, setSocialLoading] = useState<
    "google" | "passkey" | null
  >(null);
  const [collectedEmail, setCollectedEmail] = useState(
    searchParams.get("email") || "",
  );

  const emailSchema = z.object({
    email: z.string().trim().email(t("validation.invalidEmail")),
  });
  const codeSchema = z.object({
    code: z
      .string()
      .min(6, t("validation.incompleteCode"))
      .max(6, t("validation.incompleteCode"))
      .regex(/^\d+$/, t("validation.numbersOnly")),
  });

  type EmailInput = z.infer<typeof emailSchema>;
  type CodeInput = z.infer<typeof codeSchema>;

  useEffect(() => {
    if (!data?.user?.id) return;
    router.push(callbackURL);
  }, [callbackURL, data?.user?.id, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => {
      setCooldown(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const conditionalPasskeyArmed = useRef(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: run once on mount, reads latest values via closure intentionally
  useEffect(() => {
    if (conditionalPasskeyArmed.current) return;
    if (typeof window === "undefined") return;
    if (!window.PublicKeyCredential?.isConditionalMediationAvailable) return;

    conditionalPasskeyArmed.current = true;

    window.PublicKeyCredential.isConditionalMediationAvailable()
      .catch(() => false)
      .then(async available => {
        if (!available) return;
        try {
          const result = await signIn.passkey({ autoFill: true });
          if (result?.data) {
            trackAuthStarted("passkey");
            if (analyticsAllowed) {
              logEvent("login_completed", undefined, { method: "passkey" });
            }
            window.location.href = callbackURL;
          }
        } catch {
          // Conditional requests are routinely cancelled (user types,
          // navigates, or no matching credential exists). Silent by design —
          // this is a passive listener, not a user-initiated action.
        }
      });
  }, []);

  const emailForm = useForm<EmailInput>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: collectedEmail },
  });

  const codeForm = useForm<CodeInput>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });

  function trackAuthStarted(method: "email_otp" | "google" | "passkey") {
    if (!analyticsAllowed) return;
    logEvent("auth_started", undefined, {
      intent: isRegisterMode ? "register" : "login",
      method,
    });
  }

  async function requestCode(values: EmailInput) {
    if (socialLoading || loading) return;
    trackAuthStarted("email_otp");
    setLoading(true);
    try {
      const email = values.email.trim().toLowerCase();
      const result = await requestAuthSignInOTP(email);

      if (!result.success) {
        if (result.errorCode === "OTP_COOLDOWN" && result.retryAfterSeconds) {
          // A code was sent moments ago: let the user type it instead of
          // leaving them stuck on the email step with only an error.
          setCooldown(result.retryAfterSeconds);
          if (step === "email") {
            setCollectedEmail(values.email.trim().toLowerCase());
            codeForm.reset({ code: "" });
            setStep("code");
            requestAnimationFrame(() => codeForm.setFocus("code"));
            return;
          }
        }
        throw new Error(
          getAuthOtpErrorMessage(
            t,
            translation,
            result,
            t("messages.loginErrorDescription"),
          ),
        );
      }

      setCollectedEmail(email);
      setCooldown(60);
      codeForm.reset({ code: "" });
      setStep("code");
      requestAnimationFrame(() => codeForm.setFocus("code"));
      if (step === "code")
        toast.success(
          t("messages.codeSentTitle"),
          t("messages.codeSentDescription", { email }),
        );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : t("messages.loginErrorDescription");
      if (step === "email")
        emailForm.setError(
          "email",
          { type: "server", message },
          { shouldFocus: true },
        );
      else toast.error(t("messages.loginErrorTitle"), message);
    } finally {
      setLoading(false);
    }
  }

  async function validateCode(values: CodeInput) {
    setLoading(true);
    try {
      const result = await signIn.emailOtp({
        email: collectedEmail,
        otp: values.code,
        name: defaultNameFromEmail(collectedEmail, t("defaultName")),
        callbackURL,
      });

      if (result.error) {
        throw new Error(
          result.error.message || t("messages.invalidCodeDescription"),
        );
      }

      if (analyticsAllowed) {
        logEvent("login_completed", undefined, { method: "email_otp" });
      }

      const destination = redirectDestination(callbackURL);
      toast.success(
        t("messages.loginSuccessTitle"),
        destination === "transfer"
          ? t("messages.loginSuccessTransfer")
          : t("messages.loginSuccessDescription", {
              destination: destination === "arena" ? t("arena") : t("event"),
            }),
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : t("messages.invalidCodeDescription");
      codeForm.setError(
        "code",
        { type: "server", message },
        { shouldFocus: true },
      );
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    trackAuthStarted("google");
    setSocialLoading("google");
    try {
      const result = await signIn.social({ provider: "google", callbackURL });
      if (result.error)
        throw new Error(result.error.message || t("messages.socialError"));
      if (analyticsAllowed) {
        logEvent("login_completed", undefined, { method: "google" });
      }
      if (result.data?.url) window.location.href = result.data.url;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("messages.socialError");
      toast.error(t("messages.loginErrorTitle"), message);
      setSocialLoading(null);
    }
  }

  async function handlePasskeyLogin() {
    trackAuthStarted("passkey");
    setSocialLoading("passkey");
    try {
      const result = await signIn.passkey();
      if (result?.error)
        throw new Error(result.error.message || t("messages.socialError"));
      if (analyticsAllowed) {
        logEvent("login_completed", undefined, { method: "passkey" });
      }
      if (result?.data) window.location.href = callbackURL;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("messages.socialError");
      toast.error(t("messages.loginErrorTitle"), message);
    } finally {
      setSocialLoading(null);
    }
  }

  const busy = loading || socialLoading !== null;
  const inputStyle =
    "mt-1.5 h-12 w-full rounded-xl border border-[#758b80] bg-white px-3.5 text-base text-[#102e22] placeholder:text-[#596e64] focus:border-[#087a48] focus:ring-2 focus:ring-[#087a48]/20 aria-invalid:border-[#ab2534]";
  const primaryStyle =
    "press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#087a48] px-4 py-2 text-base font-bold text-white transition-colors hover:bg-[#09663e] disabled:opacity-70";
  const textAction =
    "press flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-[#09663e] hover:underline disabled:text-[#496456]";
  const errorStyle = "mt-1.5 text-sm font-medium text-[#ab2534]";
  const emailError = emailForm.formState.errors.email;
  const codeError = codeForm.formState.errors.code;
  const titleStyle =
    "font-sora text-2xl font-bold leading-tight tracking-tight sm:text-[1.75rem]";

  return (
    <main className="grid min-h-dvh bg-[#f5f8f5] font-[family-name:var(--font-inter)] text-[#102e22] lg:grid-cols-[minmax(0,0.9fr)_minmax(32rem,1fr)] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#087a48]">
      <aside
        className="relative hidden bg-[#0b1814] lg:block"
        aria-hidden="true"
      >
        <Image
          src="/images/website/jb-hero-capitao-homem-4x5.webp"
          alt=""
          fill
          sizes="(min-width: 1024px) 48vw, 0px"
          className="object-cover object-[60%_center]"
        />
        <div className="absolute inset-0 bg-linear-to-t from-[#051810] via-[#051810]/25 to-transparent" />
        <p className="absolute inset-x-[9%] bottom-[10%] max-w-lg font-sora text-4xl font-extrabold leading-tight tracking-tight text-white xl:text-5xl">
          {translation("homeHero.headlineLead")}{" "}
          <span className="block text-[#a3ff82]">
            {translation("homeHero.headlineHighlight")}
          </span>
        </p>
      </aside>
      <div className="flex min-w-0 flex-col items-center justify-center px-4 py-4 sm:px-8 sm:py-8">
        <div className="w-full max-w-[440px]">
          <div className="mb-3 flex items-center justify-between sm:mb-5">
            <Link href="/" className={textAction}>
              <ArrowLeft size={18} aria-hidden />
              {t("back")}
            </Link>
            <Logo href="/" size="small" className="h-14 w-24" />
          </div>
          <div className="rounded-3xl border border-[#dce7df] bg-white px-4 py-5 shadow-[0_12px_42px_rgba(16,46,34,0.06)] sm:p-8">
            {step === "email" ? (
              <div
                key="email"
                className="space-y-4 motion-safe:animate-in motion-safe:fade-in"
              >
                <div>
                  <h1 className={titleStyle}>
                    {isRegisterMode ? t("registerTitle") : t("title")}
                  </h1>
                  <p className="mt-2 text-base leading-6 text-[#496456]">
                    {isRegisterMode
                      ? t("registerSubtitle")
                      : t("loginSubtitle")}
                  </p>
                </div>
                <form
                  className="space-y-3"
                  noValidate
                  onSubmit={emailForm.handleSubmit(requestCode)}
                >
                  <div>
                    <label
                      className="block text-sm font-semibold"
                      htmlFor="email"
                    >
                      {t("emailLabel")}
                    </label>
                    <input
                      {...emailForm.register("email")}
                      autoComplete="username webauthn"
                      autoCapitalize="none"
                      spellCheck={false}
                      aria-invalid={!!emailError}
                      aria-describedby={emailError ? "email-error" : undefined}
                      className={inputStyle}
                      id="email"
                      placeholder={t("emailPlaceholder")}
                      type="email"
                      readOnly={busy}
                    />
                    {emailError && (
                      <p role="alert" id="email-error" className={errorStyle}>
                        {emailError.message}
                      </p>
                    )}
                  </div>
                  <button
                    className={primaryStyle}
                    disabled={busy}
                    aria-busy={loading}
                    type="submit"
                  >
                    {t("sendCode")}
                    {loading && <Loader className="size-4.5" />}
                  </button>
                </form>
                <div className="flex items-center gap-3 text-sm text-[#496456] before:h-px before:flex-1 before:bg-[#dce7df] after:h-px after:flex-1 after:bg-[#dce7df]">
                  {t("or")}
                </div>
                <div className="space-y-1">
                  <button
                    className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#758b80] px-2 py-2 text-base font-semibold transition-colors hover:bg-[#f5f8f5] disabled:opacity-70"
                    disabled={busy}
                    aria-busy={socialLoading === "google"}
                    onClick={handleGoogleLogin}
                    type="button"
                  >
                    {socialLoading === "google" ? (
                      <Loader className="size-5" />
                    ) : (
                      <GoogleIcon className="size-5 shrink-0" />
                    )}
                    {t("googleLogin")}
                  </button>
                  <button
                    className={`${textAction} w-full`}
                    disabled={busy}
                    aria-busy={socialLoading === "passkey"}
                    onClick={handlePasskeyLogin}
                    type="button"
                  >
                    {socialLoading === "passkey" ? (
                      <Loader className="size-5" />
                    ) : (
                      <Fingerprint size={19} aria-hidden />
                    )}
                    {t("passkeyLogin")}
                  </button>
                </div>
              </div>
            ) : (
              <div
                key="code"
                className="motion-safe:animate-in motion-safe:fade-in"
              >
                <h1 className={titleStyle}>{t("verifyEmail")}</h1>
                <p
                  className="mt-2 text-base leading-6 text-[#496456]"
                  id="code-recipient"
                >
                  {t("codeSentTo")}{" "}
                  <strong className="block break-all font-semibold text-[#102e22]">
                    {collectedEmail}
                  </strong>
                </p>
                <button
                  className={textAction}
                  disabled={loading}
                  onClick={() => {
                    setStep("email");
                    requestAnimationFrame(() => emailForm.setFocus("email"));
                  }}
                  type="button"
                >
                  <ArrowLeft size={16} aria-hidden />
                  {t("changeEmail")}
                </button>
                <form
                  className="mt-3 space-y-3"
                  onSubmit={codeForm.handleSubmit(validateCode)}
                >
                  <div>
                    <label
                      className="block text-sm font-semibold"
                      htmlFor="otp-code"
                    >
                      {t("codeLabel")}
                    </label>
                    <input
                      {...codeForm.register("code")}
                      autoComplete="one-time-code"
                      className={
                        inputStyle +
                        " text-center font-mono text-xl tracking-[0.3em]"
                      }
                      id="otp-code"
                      inputMode="numeric"
                      maxLength={6}
                      aria-invalid={!!codeError}
                      aria-describedby={
                        codeError
                          ? "code-recipient code-error"
                          : "code-recipient"
                      }
                      type="text"
                    />
                    {codeError && (
                      <p role="alert" id="code-error" className={errorStyle}>
                        {codeError.message}
                      </p>
                    )}
                  </div>
                  <button
                    className={primaryStyle}
                    disabled={loading}
                    aria-busy={loading && !resending}
                    type="submit"
                  >
                    {loading && !resending && <Loader className="size-5" />}
                    {t("validateCode")}
                  </button>
                  <button
                    className={`${textAction} w-full`}
                    disabled={loading || cooldown > 0}
                    aria-busy={resending}
                    onClick={async () => {
                      setResending(true);
                      await requestCode({ email: collectedEmail });
                      setResending(false);
                    }}
                    type="button"
                  >
                    {resending && <Loader />}
                    {cooldown > 0
                      ? translation("athleteRsvp.resendIn", {
                          seconds: cooldown,
                        })
                      : translation("athleteRsvp.resendCode")}
                  </button>
                </form>
              </div>
            )}
            <p className="mt-3 border-t border-[#dce7df] pt-4 text-center text-sm leading-5 text-[#496456]">
              {t.rich("termsAgreement", {
                terms: chunks => (
                  <Link
                    className="press font-medium text-[#09663e] underline underline-offset-2"
                    href="/terms"
                  >
                    {chunks}
                  </Link>
                ),
                privacy: chunks => (
                  <Link
                    className="press font-medium text-[#09663e] underline underline-offset-2"
                    href="/privacy"
                  >
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          </div>
          <p className="mt-4 text-center text-sm text-[#496456]">
            <AppVersion
              label={translation("common.betaLabel")}
              version={APP.VERSION}
            />
          </p>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <PageLoader className="min-h-dvh bg-[#f5f8f5] justify-center" />
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}

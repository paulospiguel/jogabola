"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowUpRight,
  CircleAlert,
  Fingerprint,
  Mail,
} from "lucide-react";
import LanguageSelector from "@/components/language-selector";
import { AuthHero } from "./_components/auth-hero";
import { CodeEntry } from "./_components/code-entry";
import "./auth.css";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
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

function defaultNameFromEmail(email: string, fallback: string) {
  const name = email
    .split("@")[0]
    ?.replace(/[._-]+/g, " ")
    .trim();
  return name || fallback;
}

function LoginPageContent() {
  const t = useTranslations("authPage");
  const translation = useTranslations();

  const copy = useTranslations("entry");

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

  const [until, setUntil] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [locked, setLocked] = useState(false);
  function wait(seconds: number, lock = false) {
    setUntil(Date.now() + seconds * 1000);
    setCooldown(seconds);
    setLocked(lock);
  }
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
    window.location.replace(callbackURL);
  }, [callbackURL, data?.user?.id]);

  useEffect(() => {
    if (!until) return;
    function update() {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setCooldown(left);
      if (!left) {
        setUntil(0);
        setLocked(false);
      }
    }
    const timer = window.setInterval(update, 500);
    return () => window.clearInterval(timer);
  }, [until]);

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
        const seconds = result.retryAfterSeconds;
        if (
          seconds &&
          (result.errorCode === "OTP_LOCKED" ||
            result.errorCode === "OTP_COOLDOWN")
        ) {
          setCollectedEmail(email);
          codeForm.reset({ code: "" });
          wait(seconds, result.errorCode === "OTP_LOCKED");
          setStep("code");
          return;
        }
        const message =
          result.errorCode === "RATE_LIMITED"
            ? seconds
              ? t("messages.rateLimited", { seconds })
              : t("messages.rateLimitedGeneric")
            : t("messages.email.EMAIL_SEND_FAILED");
        if (step === "email")
          emailForm.setError(
            "email",
            { type: "server", message },
            { shouldFocus: true },
          );
        else toast.error(t("messages.loginErrorTitle"), message);
        return;
      }
      setCollectedEmail(email);
      wait(60);
      codeForm.reset({ code: "" });
      setStep("code");
      if (step === "code")
        toast.success(
          t("messages.codeSentTitle"),
          t("messages.codeSentDescription", { email }),
        );
    } catch {
      const message = t("messages.loginErrorDescription");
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
    if (loading || locked) return;
    setLoading(true);
    try {
      const result = await signIn.emailOtp({
        email: collectedEmail,
        otp: values.code,
        name: defaultNameFromEmail(collectedEmail, t("defaultName")),
        callbackURL,
      });

      if (result.error) {
        const reason = result.error.code;
        const message =
          reason === "OTP_EXPIRED"
            ? copy("expired")
            : reason === "TOO_MANY_ATTEMPTS"
              ? copy("exhausted")
              : reason === "INVALID_OTP"
                ? copy("wrong")
                : t("messages.loginErrorDescription");
        if (reason === "OTP_EXPIRED" || reason === "TOO_MANY_ATTEMPTS")
          codeForm.reset({ code: "" });
        codeForm.setError("code", { type: "server", message });
        setLoading(false);
        return;
      }

      if (analyticsAllowed) {
        logEvent("login_completed", undefined, { method: "email_otp" });
      }

      const destination = redirectDestination(callbackURL);
      toast.success(
        t("messages.loginSuccessTitle"),
        destination === "transfer"
          ? t("messages.loginSuccessTransfer")
          : destination === "invitation"
            ? t("messages.loginSuccessInvitation")
            : t("messages.loginSuccessDescription", {
                destination: destination === "arena" ? t("arena") : t("event"),
              }),
      );
    } catch {
      const message = t("messages.loginErrorDescription");
      codeForm.setError("code", { type: "server", message });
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

      if (!result.data?.url) throw new Error();
      window.location.href = result.data.url;
    } catch {
      const message = t("messages.socialError");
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
    } catch {
      const message = t("messages.socialError");
      toast.error(t("messages.loginErrorTitle"), message);
    } finally {
      setSocialLoading(null);
    }
  }

  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const busy = !ready || loading || socialLoading !== null;
  const code = step === "code";
  const emailError = emailForm.formState.errors.email;
  const resend = () => requestCode({ email: collectedEmail });
  return (
    <main className="entry" data-code={code}>
      <div className="entry-shell">
        <header className="entry-head">
          <Link className="press" href="/">
            <ArrowLeft size={21} />
            {t("back")}
          </Link>
          <Logo href="/" className="h-[50px] w-[88px]" priority />
          <LanguageSelector compact />
        </header>
        <AuthHero key={`photo-${step}`} code={code} register={isRegisterMode} />
        <section className="entry-pane" key={step}>
          {code ? (
            <CodeEntry
              email={collectedEmail}
              form={codeForm}
              busy={busy}
              locked={locked}
              cooldown={cooldown}
              onChangeEmail={() => {
                setStep("email");
                codeForm.reset({ code: "" });
                requestAnimationFrame(() => emailForm.setFocus("email"));
              }}
              onResend={resend}
              onSubmit={validateCode}
            />
          ) : (
            <>
              <p className="entry-intro">
                {isRegisterMode ? copy("registerHint") : t("loginSubtitle")}
              </p>
              <form
                method="post"
                noValidate
                onSubmit={emailForm.handleSubmit(requestCode)}
              >
                <label htmlFor="email">{t("emailLabel")}</label>
                <div className="entry-email">
                  <Mail aria-hidden size={19} />
                  <input
                    {...emailForm.register("email")}
                    autoComplete="username webauthn"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-invalid={!!emailError}
                    aria-describedby={emailError ? "email-error" : undefined}
                    id="email"
                    placeholder={copy("placeholder")}
                    type="email"
                    disabled={!ready}
                    readOnly={busy}
                    required
                  />
                </div>
                {emailError && (
                  <p className="entry-error" role="alert" id="email-error">
                    <CircleAlert size={17} aria-hidden />
                    {emailError.message}
                  </p>
                )}
                <button
                  type="submit"
                  className="entry-primary press"
                  disabled={busy}
                  aria-busy={loading}
                >
                  {t("sendCode")}
                  {loading ? (
                    <Loader size="sm" />
                  ) : (
                    <ArrowUpRight size={20} aria-hidden />
                  )}
                </button>
              </form>
              <div className="entry-or">{t("or")}</div>
              <button
                type="button"
                className="press entry-other"
                disabled={busy}
                aria-busy={socialLoading === "google"}
                onClick={handleGoogleLogin}
              >
                {socialLoading === "google" ? (
                  <Loader size="sm" />
                ) : (
                  <GoogleIcon aria-hidden className="size-[22px]" />
                )}
                {t("googleLogin")}
              </button>
              {isRegisterMode && (
                <p className="entry-account">{copy("account")}</p>
              )}
              <button
                type="button"
                className={
                  isRegisterMode ? "press entry-existing" : "press entry-other"
                }
                disabled={busy}
                aria-busy={socialLoading === "passkey"}
                onClick={handlePasskeyLogin}
              >
                {socialLoading === "passkey" ? (
                  <Loader size="sm" />
                ) : (
                  <Fingerprint size={22} aria-hidden />
                )}
                {isRegisterMode ? copy("myKey") : t("passkeyLogin")}
              </button>
            </>
          )}
          <footer>
            <p>
              {t.rich("termsAgreement", {
                terms: chunks => (
                  <Link className="press" href="/terms">
                    {chunks}
                  </Link>
                ),
                privacy: chunks => (
                  <Link className="press" href="/privacy">
                    {chunks}
                  </Link>
                ),
              })}
            </p>
            <small>
              <AppVersion
                label={translation("common.betaLabel")}
                version={APP.VERSION}
              />
            </small>
          </footer>
        </section>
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

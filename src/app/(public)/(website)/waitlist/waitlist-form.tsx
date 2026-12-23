"use client";
import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { joinWaitlist } from "@/actions/waitlist.actions";
import { Loader } from "@/components/ui/loader";
import type { WaitlistPlan } from "@/constants/plans";
import { signOut } from "@/lib/auth-client";
import { FEATURES } from "@/lib/features";
import { useAnalytics, useAnalyticsConsent } from "@/providers/analytics";
import { SiteLink } from "../_components/site-links";
import { useSiteEntry } from "../_components/site-navigation";
import { SiteShot } from "../_components/site-shot";

interface WaitlistProps {
  initialEmail: string;
  plan?: WaitlistPlan;
}
function WaitlistAccess({
  busy,
  logout,
}: {
  busy: "submit" | "logout" | null;
  logout: () => void;
}) {
  const { session, isPending, limited, ready } = useSiteEntry();
  const t = useTranslations("touchline");
  const w = useTranslations("waitlist");
  const site = useTranslations();
  if (isPending) return null;
  return session ? (
    <div className="site-session">
      <p>{w.rich("sessionActive", { email: () => session.user.email })}</p>
      <button
        type="button"
        className="press site-link"
        disabled={!ready || !!busy}
        onClick={logout}
      >
        {busy === "logout" && <Loader />}
        {w("logout")}
      </button>
      {limited ? (
        <b>{t("inactive")}</b>
      ) : (
        <SiteLink href="/arena">{site("homePlans.arena")}</SiteLink>
      )}
    </div>
  ) : (
    <div className="site-login">
      <span>{w("alreadyHaveAccess")}</span>
      <Link className="press site-link" href="/auth">
        {w("signIn")}
        <ArrowUpRight size={18} aria-hidden />
      </Link>
    </div>
  );
}

export function WaitlistForm({ initialEmail, plan }: WaitlistProps) {
  const t = useTranslations("touchline");
  const w = useTranslations("waitlist");
  const site = useTranslations();
  const { ready } = useSiteEntry();
  const analyticsAllowed = useAnalyticsConsent();
  const { logEvent } = useAnalytics();
  const [busy, setBusy] = useState<"submit" | "logout" | null>(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<"name" | "email" | "request" | null>(null);
  const success = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (done) success.current?.focus();
  }, [done]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const name = form.querySelector<HTMLInputElement>("#list-name");
    const email = form.querySelector<HTMLInputElement>("#list-email");
    if (!name || !email) return;
    if (name.value.trim().length < 2) {
      setError("name");
      name.focus();
      return;
    }
    if (!email.validity.valid) {
      setError("email");
      email.focus();
      return;
    }
    setError(null);
    setBusy("submit");
    try {
      const result = await joinWaitlist({
        name: name.value.trim(),
        email: email.value.trim(),
        plan,
      });
      if (!result.success) {
        if (typeof result.error === "object" && result.error.email) {
          setError("email");
          email.focus();
        } else setError("request");
        return;
      }
      setDone(true);
    } catch {
      setError("request");
      return;
    } finally {
      setBusy(null);
    }
    if (analyticsAllowed)
      logEvent("waitlist_joined", undefined, plan ? { plan } : undefined);
  }
  async function logout() {
    setBusy("logout");
    setError(null);
    try {
      const response = await signOut();
      if (response.error) setError("request");
      else window.location.assign("/");
    } catch {
      setError("request");
    } finally {
      setBusy(null);
    }
  }
  return (
    <main className="site-pages site-list">
      <SiteShot kind="list">
        <h1>
          {t(done ? "joinedLead" : "waitLead")}{" "}
          <em>{t(done ? "joinedEnd" : "waitEnd")}</em>
        </h1>
      </SiteShot>
      {done ? (
        <section className="site-success">
          <Check size={56} aria-hidden />
          <h2 tabIndex={-1} ref={success}>
            {t("received")}
          </h2>
          <p>{t("notice")}</p>
          <SiteLink primary href="/">
            {w("backToHome")}
          </SiteLink>
          <Link href="/roadmap" className="press site-link">
            {t("seeRoad")}
          </Link>
        </section>
      ) : (
        <div className="site-register">
          <p>{t(FEATURES.clubCalendar ? "waitIntro" : "teamWaitIntro")}</p>
          {plan && (
            <p>
              {w("interestedPlan", {
                plan: site(`pricingPage.plans.${plan}.name`),
              })}
            </p>
          )}
          <form method="post" onSubmit={submit} noValidate>
            {(["name", "email"] as const).map(field => (
              <div key={field}>
                <label htmlFor={`list-${field}`}>
                  {site(`contact.${field}`)}
                </label>
                <input
                  id={`list-${field}`}
                  disabled={!ready}
                  autoComplete={field}
                  type={field === "email" ? "email" : "text"}
                  required
                  minLength={field === "name" ? 2 : undefined}
                  defaultValue={field === "email" ? initialEmail : undefined}
                  aria-invalid={error === field}
                  aria-describedby={
                    error === field ? "list-problem" : undefined
                  }
                  onInput={() => {
                    if (error === field) setError(null);
                  }}
                  placeholder={w(`${field}Placeholder`)}
                />
                {error === field && (
                  <p role="alert" id="list-problem">
                    {t(`${field}Error`)}
                  </p>
                )}
              </div>
            ))}
            {error === "request" && <p role="alert">{t("retry")}</p>}
            <button
              type="submit"
              className="site-cta press"
              disabled={!ready || !!busy}
              aria-busy={busy === "submit"}
            >
              {t("list")}
              {busy === "submit" ? (
                <Loader />
              ) : (
                <ArrowUpRight aria-hidden size={18} />
              )}
            </button>
          </form>
          <p className="site-policy">
            {t.rich("policy", {
              link: text => (
                <Link className="press" href="/privacy">
                  {text}
                </Link>
              ),
            })}
          </p>
          <WaitlistAccess busy={busy} logout={logout} />
        </div>
      )}
    </main>
  );
}

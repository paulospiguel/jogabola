"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense, useEffect, useState } from "react";
import { joinWaitlist } from "@/actions/waitlist.actions";
import { Loader } from "@/components/ui/loader";
import { PageLoader } from "@/components/ui/page-loader";
import { signOut, useSession } from "@/lib/auth-client";
import { useAnalytics, useAnalyticsConsent } from "@/providers/analytics";

function WaitlistContent() {
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const analyticsAllowed = useAnalyticsConsent();
  const { logEvent } = useAnalytics();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const emailParam = searchParams.get("email");
    if (emailParam) {
      setEmail(emailParam);
    }
  }, [searchParams]);

  const t = useTranslations("common");
  const tWaitlist = useTranslations("waitlist");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await joinWaitlist({ name, email });

    if (result.success) {
      if (analyticsAllowed) {
        logEvent("waitlist_joined");
      }
      setDone(true);
    } else {
      const err = result.error;
      if (typeof err === "string") {
        setError(err);
      } else {
        const msgs = Object.values(err ?? {}).flat();
        setError(msgs[0] ?? tWaitlist("error"));
      }
    }

    setLoading(false);
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-arena-bg text-arena-text">
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 pt-28 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md"
        >
          {/* Beta badge */}
          <div className="mb-6 flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-arena-primary/30 bg-arena-primary/10 px-3 py-1 text-xs font-semibold tracking-widest text-arena-primary uppercase">
              <span className="size-1.5 animate-pulse rounded-full bg-arena-primary" />
              {t("comingSoon")}
            </span>
          </div>

          <AnimatePresence mode="wait">
            {done ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-2xl border border-arena-border bg-arena-surface p-5 sm:p-8 text-center"
              >
                <CheckCircle className="mx-auto mb-4 size-12 text-arena-primary" />
                <h2 className="mb-2 text-xl font-bold text-arena-text">
                  {tWaitlist("successTitle")}
                </h2>
                <p className="text-sm text-arena-text-sec">
                  {tWaitlist("successDescription")}
                </p>
                <Link
                  href="/"
                  className="press mt-6 inline-flex items-center gap-1.5 text-sm text-arena-text-sec transition-colors hover:text-arena-primary"
                >
                  {tWaitlist("backToHome")}
                </Link>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                exit={{ opacity: 0 }}
                className="rounded-2xl border border-arena-border bg-arena-surface p-5 sm:p-8"
              >
                <h1 className="mb-2 font-sora text-2xl font-bold tracking-tight text-arena-text">
                  {tWaitlist("arena")}
                </h1>
                <p className="mb-6 text-base leading-relaxed text-arena-text-sec">
                  {tWaitlist("description")}
                </p>

                <form onSubmit={handleSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="waitlist-name"
                      className="mb-1.5 block text-sm font-semibold text-arena-text"
                    >
                      {tWaitlist("namePlaceholder")}
                    </label>
                    <input
                      id="waitlist-name"
                      autoComplete="name"
                      type="text"
                      placeholder={tWaitlist("namePlaceholder")}
                      value={name}
                      onChange={e => setName(e.target.value)}
                      required
                      minLength={2}
                      className="h-12 w-full rounded-xl border border-[#758b80] bg-arena-surface px-4 text-base text-arena-text placeholder:text-arena-text-muted outline-none transition-all focus:border-arena-primary/60 focus:ring-2 focus:ring-arena-primary/15"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="waitlist-email"
                      className="mb-1.5 block text-sm font-semibold text-arena-text"
                    >
                      {tWaitlist("emailPlaceholder")}
                    </label>
                    <input
                      id="waitlist-email"
                      autoComplete="email"
                      type="email"
                      placeholder={tWaitlist("emailPlaceholder")}
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      className="h-12 w-full rounded-xl border border-[#758b80] bg-arena-surface px-4 text-base text-arena-text placeholder:text-arena-text-muted outline-none transition-all focus:border-arena-primary/60 focus:ring-2 focus:ring-arena-primary/15"
                    />
                  </div>

                  <AnimatePresence>
                    {error && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="text-xs text-arena-danger"
                      >
                        {error}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <button
                    type="submit"
                    aria-label={tWaitlist("submitBtn")}
                    aria-busy={loading}
                    disabled={loading}
                    className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-arena-primary text-base font-semibold text-arena-on-primary transition-all hover:bg-arena-primary/90 disabled:opacity-60"
                  >
                    {loading && <Loader />}
                    {tWaitlist("submitBtn")}
                    {!loading && <ArrowRight className="size-4" />}
                  </button>
                </form>

                <p className="mt-4 text-center text-xs text-arena-text-muted">
                  {session ? (
                    <>
                      {tWaitlist.rich("sessionActive", {
                        email: _chunks => (
                          <span className="text-arena-text-sec font-semibold">
                            {session.user.email}
                          </span>
                        ),
                      })}{" "}
                      <button
                        type="button"
                        disabled={isLoggingOut}
                        aria-busy={isLoggingOut}
                        onClick={async () => {
                          setIsLoggingOut(true);
                          await signOut().catch(() => null);
                          setIsLoggingOut(false);
                        }}
                        className="press relative inline-flex items-center gap-1 cursor-pointer font-semibold text-arena-primary after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[''] underline underline-offset-2 transition-colors hover:text-arena-primary/80"
                      >
                        {isLoggingOut && <Loader />}
                        {tWaitlist("logout")}
                      </button>
                    </>
                  ) : (
                    <>
                      {tWaitlist("alreadyHaveAccess")}{" "}
                      <Link
                        href="/auth"
                        className="press text-arena-text-sec underline underline-offset-2 transition-colors hover:text-arena-primary"
                      >
                        {tWaitlist("signIn")}
                      </Link>
                    </>
                  )}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}

export default function WaitlistPage() {
  return (
    <Suspense
      fallback={
        <PageLoader className="min-h-screen bg-arena-bg justify-center" />
      }
    >
      <WaitlistContent />
    </Suspense>
  );
}

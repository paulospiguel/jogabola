import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/logo";
import { getCachedSession } from "@/lib/get-session";
import { EventLoginLink } from "./_components/event-login-link";

export default async function AthleteEventNotFound() {
  const [t, session] = await Promise.all([
    getTranslations("athleteEventPublic"),
    getCachedSession(),
  ]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-arena-bg px-4 text-center">
      <Logo size="medium" variant="white" className="max-w-full" />
      <p className="text-sm text-arena-text-muted">{t("eventNotFound")}</p>
      {!session?.user && (
        <>
          <p className="max-w-xs text-arena-text">{t("notFoundLogin")}</p>
          <EventLoginLink label={t("login")} />
        </>
      )}
      <Link
        href="/"
        className="press flex min-h-11 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold text-arena-primary hover:text-arena-primary/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arena-primary"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        {t("backToHome")}
      </Link>
    </main>
  );
}

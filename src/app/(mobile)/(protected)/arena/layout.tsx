import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { BottomNav } from "@/components/arena/bottom-nav";
import { DesktopTopBar } from "@/components/arena/desktop-top-bar";
import DotGrid from "@/components/arena/dot-grid";
import { MobileTopBar } from "@/components/arena/mobile-top-bar";
import { PasskeyPromptGate } from "@/components/arena/passkey-prompt-gate";
import { ArenaSidebar } from "@/components/arena/sidebar";
import { TeamGateProvider } from "@/components/arena/team-gate-context";
import { SidebarProvider } from "@/components/ui/sidebar";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { getCachedSession } from "@/lib/get-session";
import { listMyTeamSummaries } from "@/lib/team-summaries";

export default async function ArenaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCachedSession();
  const user = session?.user;

  if (!user) {
    redirect("/auth");
  }

  if (!user.onboardingCompleted) {
    redirect("/onboarding");
  }

  const role: string | null = user?.role ?? null;
  // Owner (even without a roster row), staff or athlete on active teams count.
  const [accessibleTeams, passkeyRecord] = await Promise.all([
    listMyTeamSummaries(user.id),
    db.query.passkey.findFirst({
      where: eq(schema.passkey.userId, user.id),
    }),
  ]);

  const hasTeam = accessibleTeams.length > 0;
  const hasPasskey = Boolean(passkeyRecord);

  const t = await getTranslations("passkeyPrompt");
  const passkeyTranslations = {
    title: t("title"),
    description: t("description"),
    feature1Title: t("feature1Title"),
    feature1Sub: t("feature1Sub"),
    feature2Title: t("feature2Title"),
    feature2Sub: t("feature2Sub"),
    yes: t("yes"),
    no: t("no"),
    skip: t("skip"),
    success: t("success"),
    error: t("error"),
  };

  return (
    <SidebarProvider defaultOpen={false}>
      <TeamGateProvider role={role} hasTeam={hasTeam}>
        <PasskeyPromptGate
          hasPasskey={hasPasskey}
          userId={user.id}
          translations={passkeyTranslations}
        />
        <div className="jb-arena flex min-h-screen w-full">
          <div className="jb-arena-bg" aria-hidden="true">
            <DotGrid
              activeColor="#7CFF4F"
              baseColor="#263244"
              dotSize={3}
              gap={26}
              proximity={130}
              resistance={760}
              returnDuration={1.4}
              shockRadius={230}
              shockStrength={4.5}
              speedTrigger={120}
            />
          </div>

          <ArenaSidebar />

          <MobileTopBar />

          <main className="jb-arena-shell relative flex min-w-0 flex-1 flex-col pt-16 md:pt-0">
            <DesktopTopBar />
            <div className="min-w-0 flex-1">{children}</div>
          </main>

          <BottomNav />
        </div>
      </TeamGateProvider>
    </SidebarProvider>
  );
}

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/arena/bottom-nav";
import { DesktopTopBar } from "@/components/arena/desktop-top-bar";
import { ArenaTeamScope } from "@/components/arena/locked-team-context";
import { MobileTopBar } from "@/components/arena/mobile-top-bar";
import { PasskeyPromptGate } from "@/components/arena/passkey-prompt-gate";
import { ArenaSidebar } from "@/components/arena/sidebar";
import { TeamGateProvider } from "@/components/arena/team-gate-context";
import { SidebarProvider } from "@/components/ui/sidebar";
import { SIDEBAR_COOKIE_NAME } from "@/components/ui/sidebar-state";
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

  const menuUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
  };
  const hasTeam = accessibleTeams.length > 0;
  const hasPasskey = Boolean(passkeyRecord);
  const sidebarOpen =
    (await cookies()).get(SIDEBAR_COOKIE_NAME)?.value !== "false";

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <TeamGateProvider
        key={user.id}
        accountId={user.id}
        role={role}
        hasTeam={hasTeam}
      >
        <PasskeyPromptGate enabled={hasTeam && !hasPasskey} userId={user.id} />
        <ArenaTeamScope>
          <div className="jb-arena flex min-h-screen w-full">
            <ArenaSidebar />

            <MobileTopBar user={menuUser} />

            <main className="jb-arena-shell relative flex min-w-0 flex-1 flex-col pt-16 md:pt-0">
              <DesktopTopBar user={menuUser} />
              <div className="min-w-0 flex-1">{children}</div>
            </main>

            <BottomNav />
          </div>
        </ArenaTeamScope>
      </TeamGateProvider>
    </SidebarProvider>
  );
}

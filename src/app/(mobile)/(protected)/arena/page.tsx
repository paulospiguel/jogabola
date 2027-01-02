import { and, eq, isNotNull, sql } from "drizzle-orm";
import { Suspense } from "react";
import { db } from "@/db/client";
import { profile, teams } from "@/db/schema";
import { FEATURES } from "@/lib/features";
import { getCachedSession } from "@/lib/get-session";
import { savedManagementIntent } from "@/lib/onboarding-continuation";
import { ArenaDashboard } from "./_components/arena-dashboard";
import { ManagementStart } from "./_components/management-start";
import { PersonalCallupLinks } from "./_components/personal-callup-links";

export default async function ArenaPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string | string[] }>;
}) {
  const session = await getCachedSession();
  const user = session?.user;

  if (
    user?.onboardingCompleted &&
    user.role === "captain" &&
    (await searchParams).start === "management"
  ) {
    const [saved] = await db
      .select({
        choice: sql<unknown>`${profile.customFields}->'survey_v1'`,
      })
      .from(profile)
      .where(eq(profile.userId, user.id));
    const intent = savedManagementIntent(saved?.choice, FEATURES.clubCalendar);
    if (intent) {
      const archivedTeams = await db
        .select({ id: teams.id, name: teams.name })
        .from(teams)
        .where(and(eq(teams.ownerId, user.id), isNotNull(teams.archivedAt)))
        .orderBy(teams.name);
      return (
        <ManagementStart
          key={user.id}
          accountId={user.id}
          intent={intent}
          archivedTeams={archivedTeams}
        />
      );
    }
  }

  return (
    <ArenaDashboard
      userId={user?.id ?? ""}
      personal={
        user && (
          <Suspense>
            <PersonalCallupLinks userId={user.id} />
          </Suspense>
        )
      }
    />
  );
}

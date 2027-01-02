import { and, asc, eq, gte, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db/client";
import { clubs, matchSessions, teamPages, teams } from "@/db/schema";
import { active } from "@/features/team-page/data";
import { Editor } from "@/features/team-page/editor";
import { initialPage, pageSchema } from "@/features/team-page/model";
import { siteMessages } from "@/features/team-page/site-messages";
import { locales } from "@/i18n/configs";
import { getAuthUser } from "@/lib/action-helpers";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ teamId?: string }>;
}) {
  const user = await getAuthUser();
  const id = Number((await searchParams).teamId ?? user?.teamId);
  if (!user || !Number.isSafeInteger(id) || id < 1) notFound();
  const [row] = await db
    .select({ team: teams, settings: teamPages })
    .from(teams)
    .leftJoin(clubs, eq(teams.clubId, clubs.id))
    .leftJoin(teamPages, eq(teamPages.teamId, teams.id))
    .where(and(eq(teams.id, id), eq(teams.ownerId, user.id), active));
  if (!row) notFound();
  const { team, settings } = row;
  const events = await db
    .select({
      title: matchSessions.title,
      place: matchSessions.location,
      date: matchSessions.startsAt,
    })
    .from(matchSessions)
    .where(
      and(
        eq(matchSessions.teamId, id),
        gte(matchSessions.startsAt, new Date()),
        ne(matchSessions.status, "cancelled"),
      ),
    )
    .orderBy(asc(matchSessions.startsAt))
    .limit(20);
  const messages = Object.fromEntries(
    await Promise.all(
      locales.map(async locale => [locale, await siteMessages(locale)]),
    ),
  );
  return (
    <Editor
      key={id}
      team={{ id, name: team.name, slug: team.slug, logo: team.logoUrl }}
      events={events}
      messages={messages}
      initial={
        settings
          ? pageSchema.parse(settings.draft)
          : initialPage(team.description ?? "")
      }
      revision={settings?.revision ?? 0}
      published={!!settings?.published}
    />
  );
}

import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getUserLocale } from "@/lib/utils";
import { publishedTeam } from "./data";
import type { View } from "./model";
import { TeamSite } from "./site";
import { siteMessages } from "./site-messages";

const required = { home: null, roster: "roster", calendar: "agenda" } as const;

/** Shared by the public routes: one team page, in the language the team chose. */
export async function PublicTeamPage({
  params,
  view,
}: {
  params: Promise<{ slug: string }>;
  view: View;
}) {
  const { slug } = await params;
  const team = await publishedTeam(slug);
  const section = required[view];
  if (!team || (section && !team.page.sections.includes(section))) notFound();
  const chosen = team.page.language ?? "auto";
  const locale = chosen === "auto" ? await getUserLocale() : chosen;
  // Runs on the server only; the browser receives this same value.
  const now = Date.now();
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={await siteMessages(locale)}
    >
      <main lang={locale}>
        <TeamSite {...team} slug={slug} view={view} now={now} />
      </main>
    </NextIntlClientProvider>
  );
}

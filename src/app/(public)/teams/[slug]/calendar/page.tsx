import { notFound } from "next/navigation";
import { publishedTeam } from "@/features/team-page/data";
import { TeamSite } from "@/features/team-page/site";

export const dynamic = "force-dynamic";
export default async function TeamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const team = await publishedTeam(slug);
  if (!team || !team.page.sections.includes("agenda")) notFound();
  return (
    <main>
      <TeamSite now={Date.now()} {...team} slug={slug} view="calendar" />
    </main>
  );
}

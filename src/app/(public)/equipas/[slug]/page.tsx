import { notFound } from "next/navigation";
import { publishedTeam } from "@/features/team-page/data";
import { TeamSite } from "@/features/team-page/site";
export const dynamic = "force-dynamic";
export default async function TeamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const team = await publishedTeam((await params).slug);
  if (!team) notFound();
  return (
    <main>
      <TeamSite {...team} />
    </main>
  );
}

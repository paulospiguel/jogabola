import { PublicTeamPage } from "@/features/team-page/public-page";

export const dynamic = "force-dynamic";
export default function TeamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <PublicTeamPage params={params} view="calendar" />;
}

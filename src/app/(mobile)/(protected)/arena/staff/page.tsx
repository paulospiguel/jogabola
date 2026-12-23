import { notFound } from "next/navigation";
import { getTeamStaff } from "@/actions/team-staff.actions";
import { getAuthUser } from "@/lib/action-helpers";
import { listMyTeamSummaries } from "@/lib/team-summaries";
import { StaffList } from "./_components/staff-list";

/**
 * Staff section: owner and staff only. Focused on people, titles, and
 * permissions; ownership transfer lives in the Team Profile (/arena/team).
 */
export default async function ArenaStaffPage() {
  const user = await getAuthUser();
  if (!user) notFound();

  // Same resolution as the client's `useTeams`: active session team, else first active team.
  const teams = await listMyTeamSummaries(user.id);
  const team = teams.find(item => item.id === user.teamId) ?? teams[0];
  if (!team) notFound();
  const teamId = team.id;

  const result = await getTeamStaff({ teamId });
  if (!result.success) notFound();

  const viewerIsOwner = result.data.some(
    entry => entry.title === "owner" && entry.userId === user.id,
  );

  return (
    <StaffList
      key={teamId}
      teamName={team.name}
      inClub={team.clubId !== null}
      initialStaff={result.data}
      teamId={teamId}
      viewerId={user.id}
      viewerIsOwner={viewerIsOwner}
    />
  );
}

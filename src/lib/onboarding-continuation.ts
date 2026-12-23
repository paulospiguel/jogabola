import { FEATURES } from "./features";
import { type Orientation, orientations, type SurveyData } from "./onboarding";

export type ManagementIntent = Exclude<Orientation, "undecided">;
type Choice = Pick<SurveyData, "role" | "managementIntent">;

export function offeredOrientations(
  clubCalendar: boolean = FEATURES.clubCalendar,
) {
  return orientations.filter(choice => clubCalendar || choice !== "club");
}

// Only the entry point crosses the URL. The account's saved choice stays private.
export function onboardingDestination(
  answers?: Choice,
  clubCalendar: boolean = FEATURES.clubCalendar,
) {
  return savedManagementIntent(answers, clubCalendar)
    ? "/arena?start=management"
    : "/arena";
}

export function savedManagementIntent(
  value: unknown,
  clubCalendar: boolean,
): ManagementIntent | null {
  if (
    !value ||
    typeof value !== "object" ||
    !("role" in value) ||
    value.role !== "captain" ||
    !("managementIntent" in value)
  )
    return null;
  if (value.managementIntent === "team") return "team";
  return clubCalendar && value.managementIntent === "club" ? "club" : null;
}

// Active selection can lag behind the first team refetch. Keep the dashboard
// mounted so the post-create roster choice survives that transition.
export function canStartTeamDirectly(teams: readonly { isOwner: boolean }[]) {
  return teams.length === 0 || (teams.length === 1 && teams[0].isOwner);
}

// Presentation only. Teams are active summaries. Each write rechecks access.
export function managementOptions<
  T extends { isOwner: boolean; clubId: number | null },
>(intent: ManagementIntent, teams: readonly T[]) {
  return teams.filter(
    team => team.isOwner && (intent === "team" || team.clubId === null),
  );
}

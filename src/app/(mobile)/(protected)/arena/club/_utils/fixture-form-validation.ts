import { ClubActionError, FIELD_FOR_DOMAIN_ERROR } from "./club-action-error";
import {
  CLUB_CALENDAR_TIME_ZONE,
  parseWallTime,
  type WallTimeProblem,
} from "./club-calendar-time";

export type FixtureFieldName =
  | "teamId"
  | "seasonId"
  | "opponentId"
  | "competitionName"
  | "startsAt"
  | "time"
  | "matchSessionId";

export type FixtureFieldErrors = Partial<Record<FixtureFieldName, string>>;

export const FIXTURE_FIELD_ORDER: FixtureFieldName[] = [
  "teamId",
  "seasonId",
  "opponentId",
  "competitionName",
  "startsAt",
  "time",
  "matchSessionId",
];

/** The shared name codes read better with the field they refer to. */
const COMPETITION_CODES: Record<string, string> = {
  VALIDATION_CLUB_CALENDAR_NAME_TOO_SHORT:
    "VALIDATION_COMPETITION_NAME_TOO_SHORT",
  VALIDATION_CLUB_CALENDAR_NAME_TOO_LONG:
    "VALIDATION_COMPETITION_NAME_TOO_LONG",
};

/** Which field a wall-time problem belongs to, and its validation code. */
const WALL_TIME_ERRORS: Record<
  WallTimeProblem,
  { field: "startsAt" | "time"; code: string }
> = {
  dateMissing: { field: "startsAt", code: "VALIDATION_FIXTURE_DATE_REQUIRED" },
  dateInvalid: { field: "startsAt", code: "VALIDATION_DATE_INVALID" },
  timeMissing: { field: "time", code: "VALIDATION_FIXTURE_TIME_REQUIRED" },
  timeInvalid: { field: "time", code: "VALIDATION_FIXTURE_TIME_INVALID" },
  nonexistent: { field: "time", code: "VALIDATION_FIXTURE_TIME_NONEXISTENT" },
};

export interface FixtureFormValues {
  teamId: string;
  seasonId: string;
  opponentId: string;
  competitionName: string;
  date: string;
  time: string;
  matchSessionId: string;
}

export interface FixtureMessageResolver {
  field: (code: string | undefined) => string | undefined;
  error: (code: string | null | undefined) => string;
}

function resolveFieldCode(field: FixtureFieldName, code: string): string {
  return field === "competitionName" ? (COMPETITION_CODES[code] ?? code) : code;
}

export function validateFixtureForm(
  values: FixtureFormValues,
  messages: FixtureMessageResolver,
): {
  input: Record<string, unknown> | null;
  errors: FixtureFieldErrors;
} {
  const next: FixtureFieldErrors = {};
  if (!values.teamId) next.teamId = messages.field("VALIDATION_TEAM_REQUIRED");
  if (!values.seasonId)
    next.seasonId = messages.field("VALIDATION_SEASON_REQUIRED");
  if (!values.opponentId)
    next.opponentId = messages.field("VALIDATION_OPPONENT_REQUIRED");

  const competition = values.competitionName.trim();
  if (competition.length < 2) {
    next.competitionName = messages.field(
      "VALIDATION_COMPETITION_NAME_TOO_SHORT",
    );
  } else if (competition.length > 80) {
    next.competitionName = messages.field(
      "VALIDATION_COMPETITION_NAME_TOO_LONG",
    );
  }

  const wallTime = parseWallTime(
    values.date,
    values.time,
    CLUB_CALENDAR_TIME_ZONE,
  );
  const startsAt = "instant" in wallTime ? wallTime.instant : null;
  if ("problem" in wallTime) {
    const { field, code } = WALL_TIME_ERRORS[wallTime.problem];
    next[field] = messages.field(code);
  }

  if (Object.keys(next).length > 0 || !startsAt) {
    return { input: null, errors: next };
  }

  return {
    errors: next,
    input: {
      teamId: Number(values.teamId),
      seasonId: Number(values.seasonId),
      opponentId: Number(values.opponentId),
      competitionName: competition,
      startsAt: startsAt.toISOString(),
      ...(values.matchSessionId
        ? { matchSessionId: Number(values.matchSessionId) }
        : {}),
    },
  };
}

export function mapFixtureMutationError(
  error: unknown,
  messages: FixtureMessageResolver,
): { errors: FixtureFieldErrors; alert: string } {
  if (!(error instanceof ClubActionError)) {
    return { errors: {}, alert: messages.error("UNKNOWN_ERROR") };
  }
  if (error.code === "VALIDATION_ERROR") {
    const next: FixtureFieldErrors = {};
    for (const name of FIXTURE_FIELD_ORDER) {
      const code = error.fieldErrors[name]?.[0];
      if (code) next[name] = messages.field(resolveFieldCode(name, code));
    }
    return { errors: next, alert: messages.error("VALIDATION_ERROR") };
  }
  const field = FIELD_FOR_DOMAIN_ERROR[error.code] as
    | FixtureFieldName
    | undefined;
  if (field && FIXTURE_FIELD_ORDER.includes(field)) {
    return { errors: { [field]: messages.error(error.code) }, alert: "" };
  }
  return { errors: {}, alert: messages.error(error.code) };
}

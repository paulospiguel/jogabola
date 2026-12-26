// A controlled rehearsal of one consented cohort, never an SDK payload.
// Keys are temporary labels assigned by the test harness, never product IDs.
// Only include verified, committed actions with complete first-event coverage.
type Intent = "team" | "club";
interface Observation {
  at: number;
  // Source order is required when clocks tie, independent of delivery order.
  order: number;
  consented: boolean;
}
type Action =
  | { name: "landing_cta_clicked"; intent: Intent; click: number }
  | {
      name: "onboarding_completed";
      actor: number;
      intent: Intent | null;
      role: "captain" | "athlete";
    }
  | {
      name: "team_created" | "club_created" | "team_attached";
      actor: number;
      team: number;
    }
  | { name: "event_created"; actor: number; team: number; callup: number }
  | {
      name: "attendance_confirmed" | "guest_rsvp_completed";
      actor: number;
      callup: number;
      status: "confirmed" | "reserve";
    };

export type JourneyFact = Observation & Action;

interface Journey {
  start: number;
  intent: Intent;
  team?: number;
  association?: "club_created" | "team_attached";
  callup?: number;
  reply?: boolean;
}

export const clubTeamFollowUpMs = 7 * 86_400_000;

export function rehearseCohort(
  facts: readonly JourneyFact[],
  start: number,
  endExclusive: number,
) {
  const clicks = { team: new Set<number>(), club: new Set<number>() };
  const journeys = new Map<number, Journey>();
  const authors = new Map<number, number>();
  const ordered = facts
    .filter(
      f =>
        f.consented === true &&
        f.at >= start &&
        f.at < endExclusive + clubTeamFollowUpMs,
    )
    .sort((a, b) => a.at - b.at || a.order - b.order);
  const positions = new Set<number>();

  for (const fact of ordered) {
    if (!Number.isSafeInteger(fact.order) || positions.has(fact.order))
      throw new Error("AMBIGUOUS_ORDER");
    positions.add(fact.order);
    if (fact.name === "landing_cta_clicked") {
      if (fact.at < endExclusive) clicks[fact.intent].add(fact.click);
      continue;
    }
    if (fact.name === "onboarding_completed") {
      if (
        fact.at < endExclusive &&
        fact.role === "captain" &&
        fact.intent &&
        !journeys.has(fact.actor)
      ) {
        journeys.set(fact.actor, { start: fact.at, intent: fact.intent });
      }
      continue;
    }
    if (
      fact.name === "attendance_confirmed" ||
      fact.name === "guest_rsvp_completed"
    ) {
      const author = authors.get(fact.callup);
      if (
        author === undefined ||
        author === fact.actor ||
        fact.status !== "confirmed"
      )
        continue;
      const journey = journeys.get(author);
      if (journey && fact.at < journey.start + clubTeamFollowUpMs)
        journey.reply = true;
      continue;
    }
    const journey = journeys.get(fact.actor);
    if (!journey || fact.at >= journey.start + clubTeamFollowUpMs) continue;
    if (fact.name === "team_created") journey.team ??= fact.team;
    if (!("team" in fact) || fact.team !== journey.team) continue;
    if (fact.name === "club_created" || fact.name === "team_attached") {
      journey.association ??= fact.name;
    } else if (fact.name === "event_created" && journey.callup === undefined) {
      journey.callup = fact.callup;
      authors.set(fact.callup, fact.actor);
    }
  }

  function summarize(intent: Intent) {
    const rows = [...journeys.values()].filter(j => j.intent === intent);
    return {
      clicks: clicks[intent].size,
      organisers: rows.length,
      firstTeams: rows.filter(j => j.team !== undefined).length,
      newClubs: rows.filter(j => j.association === "club_created").length,
      existingClubs: rows.filter(j => j.association === "team_attached").length,
      firstCallups: rows.filter(j => j.callup !== undefined).length,
      firstOther: rows.filter(j => j.reply).length,
    };
  }
  return { team: summarize("team"), club: summarize("club") };
}

import { z } from "zod";
import { clubTeamFollowUpMs } from "./club-team-cohort";

// One pair of verified aggregate exports. This module never accepts raw identities
// or tries to match an anonymous home click to a signed-in organiser.
const count = z.number().int().safe().nonnegative().nullable();
const totals = z
  .strictObject({
    clicks: count,
    organisers: count,
    firstTeams: count,
    newClubs: count,
    existingClubs: count,
    firstCallups: count,
    firstOther: count,
  })
  .refine(row => {
    const within = (value: number | null, base: number | null) =>
      value === null || (base !== null && value <= base);
    return (
      within(row.firstTeams, row.organisers) &&
      within(row.firstCallups, row.firstTeams) &&
      within(row.firstOther, row.firstCallups) &&
      // Count only the first association of the first team, in either branch.
      within(row.newClubs, row.firstTeams) &&
      within(row.existingClubs, row.firstTeams) &&
      (row.newClubs === null ||
        row.existingClubs === null ||
        row.newClubs + row.existingClubs <= (row.firstTeams ?? 0))
    );
  });

const period = z.strictObject({
  release: z.string().regex(/^[a-f0-9]{7,40}$/),
  start: z.string().date(),
  endExclusive: z.string().date(),
  observedThrough: z.string().date(),
  team: totals,
  club: totals,
});

const day = 86_400_000;
const week = 7 * day;
const exportSchema = z.strictObject({
  schema: z.literal(1),
  environment: z.enum(["synthetic", "production"]),
  viewport: z.enum(["small", "medium", "large"]),
  consentVerified: z.literal(true),
  sameDefinitions: z.literal(true),
  reference: period,
  comparison: period,
});

type Totals = z.infer<typeof totals>;

function rate(value: number | null, base: number | null) {
  return value === null || !base ? null : value / base;
}

function metrics(row: Totals) {
  const associations =
    row.newClubs === null || row.existingClubs === null
      ? null
      : row.newClubs + row.existingClubs;
  return {
    teamCreation: rate(row.firstTeams, row.organisers),
    clubAssociation: rate(associations, row.firstTeams),
    firstCallup: rate(row.firstCallups, row.organisers),
    response: rate(row.firstOther, row.firstCallups),
    activation: rate(row.firstOther, row.organisers),
  };
}

function compare(reference: Totals, comparison: Totals) {
  const before = metrics(reference);
  const after = metrics(comparison);
  const deltas = Object.entries(before).map(([key, value]) => {
    const next = after[key as keyof typeof before];
    return [
      key,
      next === null || value === null
        ? null
        : Number(((next - value) * 100).toFixed(2)),
    ];
  });
  return {
    reference: { counts: reference, rates: before },
    comparison: { counts: comparison, rates: after },
    changePercentagePoints: Object.fromEntries(deltas),
  };
}

export function clubTeamReport(input: unknown, now = Date.now()) {
  const parsed = exportSchema.safeParse(input);
  if (!parsed.success) throw new Error("INVALID_AGGREGATES");
  const { environment, viewport, reference, comparison } = parsed.data;
  const duration = (p: typeof reference) =>
    Date.parse(p.endExclusive) - Date.parse(p.start);
  const mature = (p: typeof reference) => {
    const through = Date.parse(p.observedThrough);
    return (
      through >= Date.parse(p.endExclusive) + clubTeamFollowUpMs &&
      (environment === "synthetic" || through <= now)
    );
  };
  if (
    !mature(reference) ||
    !mature(comparison) ||
    duration(reference) < week ||
    duration(reference) % week !== 0 ||
    duration(reference) !== duration(comparison) ||
    Date.parse(reference.endExclusive) + clubTeamFollowUpMs >
      Date.parse(comparison.start) ||
    reference.release.startsWith(comparison.release) ||
    comparison.release.startsWith(reference.release)
  )
    throw new Error("INCOMPARABLE_PERIODS");

  const window = ({
    release,
    start,
    endExclusive,
    observedThrough,
  }: typeof reference) => ({ release, start, endExclusive, observedThrough });
  return {
    environment,
    viewport,
    followUpDays: clubTeamFollowUpMs / day,
    reference: window(reference),
    comparison: window(comparison),
    team: compare(reference.team, comparison.team),
    club: compare(reference.club, comparison.club),
  };
}

import { sql } from "drizzle-orm";
import { attendanceResponses, matchSessions, teams } from "@/db/schema";
import type { CapacityExecutor } from "@/lib/event-capacity";

type Report = {
  weekStart: string;
  activeTeams: number;
  events: number;
  eventsWithKnownOrganizer: number;
};

/** Operational aggregate only. Run with an authorised database connection. */
export async function weeklyTeamActivation(
  executor: CapacityExecutor,
  weekStart: string,
  excludedTeamIds: number[] = [],
): Promise<Report> {
  const date = new Date(`${weekStart}T12:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(weekStart) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== weekStart ||
    date.getUTCDay() !== 1
  )
    throw new Error("INVALID_REPORT_WEEK");
  if (excludedTeamIds.some(id => !Number.isSafeInteger(id) || id <= 0))
    throw new Error("INVALID_EXCLUDED_TEAM");

  const excluded = excludedTeamIds.length
    ? sql`and t.id not in (${sql.join(
        excludedTeamIds.map(id => sql`${id}`),
        sql`, `,
      )})`
    : sql``;
  const [report] = await executor.execute<Report>(sql`
    with bounds as (
      select
        ${weekStart}::date::timestamp at time zone 'Europe/Lisbon' as from_at,
        (${weekStart}::date + 7)::timestamp at time zone 'Europe/Lisbon' as until_at
    ), covered_events as (
      select e.id, e.team_id, e.created_by, b.until_at
      from ${matchSessions} e
      join ${teams} t on t.id = e.team_id
      cross join bounds b
      where e.created_at >= b.from_at at time zone 'UTC'
        and e.created_at < b.until_at at time zone 'UTC'
        and e.status not in ('cancelled', 'canceled')
        and (t.archived_at is null or t.archived_at > b.until_at)
        ${excluded}
    ), activated as (
      select distinct e.team_id
      from covered_events e
      join ${attendanceResponses} r on r.match_session_id = e.id
      where e.created_by is not null and r.player_id <> e.created_by
        and r.status = 'confirmed'
        and r.recorded_at < e.until_at
        and (
          (r.source in ('self', 'guest') and r.player_id = r.actor_id)
          or (r.source = 'waitlist' and exists (
            select 1
            from lateral (
              select prior.source, prior.status, prior.actor_id
              from ${attendanceResponses} prior
              where prior.match_session_id = e.id and prior.player_id = r.player_id
                and prior.id < r.id
              order by prior.id desc
              limit 1
            ) previous
            where previous.source in ('self', 'guest')
              and previous.status = 'reserve' and previous.actor_id = r.player_id
          ))
        )
    )
    select ${weekStart}::text as "weekStart",
      (select count(*)::int from activated) as "activeTeams",
      (select count(*)::int from covered_events) as events,
      (select count(*)::int from covered_events where created_by is not null)
        as "eventsWithKnownOrganizer"
  `);
  return report;
}

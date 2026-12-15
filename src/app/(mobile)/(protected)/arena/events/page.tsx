import { endOfMonth, startOfMonth, startOfWeek } from "date-fns";
import { getCalendarEvents, getEvents } from "@/actions/match-sessions.actions";
import type { SessionRow } from "@/app/(mobile)/(protected)/arena/calendar/_types/calendar-events";
import type { EventView } from "@/types/events";
import { EventsList } from "./_components/events-list";

export default async function ArenaEventsPage({
  searchParams,
}: {
  searchParams?: Promise<{ view?: string }>;
}) {
  const resolvedParams = searchParams ? await searchParams : undefined;
  const initialView = resolvedParams?.view === "calendar" ? "calendar" : "list";

  const now = new Date();
  const from = startOfMonth(now);
  const to = endOfMonth(now);
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });

  const [eventsResult, calendarResult] = await Promise.all([
    getEvents({
      upcomingOnly: false,
      limit: 50,
    }),
    getCalendarEvents(from, to),
  ]);

  const events: EventView[] = eventsResult.success
    ? (eventsResult.data ?? [])
    : [];
  const calendarEvents: SessionRow[] = calendarResult.success
    ? (calendarResult.data as SessionRow[])
    : [];

  const upcoming = events.filter(e => new Date(e.startDate) >= now);
  const past = events.filter(e => new Date(e.startDate) < now);

  return (
    <EventsList
      upcoming={upcoming}
      past={past}
      initialView={initialView}
      initialCalendarEvents={calendarEvents}
      initialWeekStart={weekStart.toISOString()}
    />
  );
}

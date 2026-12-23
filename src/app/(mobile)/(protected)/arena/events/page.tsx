import { getCachedSession } from "@/lib/get-session";
import { EventsList } from "./_components/events-list";
export default async function ArenaEventsPage({
  searchParams,
}: {
  searchParams?: Promise<{ view?: string }>;
}) {
  const [session, params] = await Promise.all([
    getCachedSession(),
    searchParams,
  ]);
  return (
    <EventsList
      userId={session?.user?.id ?? ""}
      initialView={params?.view === "calendar" ? "calendar" : "list"}
    />
  );
}

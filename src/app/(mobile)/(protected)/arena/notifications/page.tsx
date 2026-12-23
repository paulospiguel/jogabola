import { redirect } from "next/navigation";
import { getNotifications } from "@/actions/notifications.actions";
import { getCachedSession } from "@/lib/get-session";
import { NotificationsList } from "./_components/notifications-list";

export default async function ArenaNotificationsPage() {
  const session = await getCachedSession();

  if (!session?.user) {
    redirect("/auth");
  }

  const result = await getNotifications().catch(() => null);
  if (!result) return <NotificationsList initialNotifications={[]} loadError />;
  if (!result.success) redirect("/auth");

  return <NotificationsList initialNotifications={result.data} />;
}

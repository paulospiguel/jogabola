import { redirect } from "next/navigation";
import { getCachedSession } from "@/lib/get-session";

export default async function ArenaSettingsPage() {
  const session = await getCachedSession();

  if (!session?.user) {
    redirect("/auth");
  }

  redirect("/arena/profile?sheet=notifications");
}

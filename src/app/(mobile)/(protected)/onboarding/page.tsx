import { redirect } from "next/navigation";
import { getCachedSession } from "@/lib/get-session";
import { roleSchema } from "@/lib/onboarding";
import { parseManagementIntent } from "@/lib/onboarding-continuation";
import { OnboardingClient } from "./_components/onboarding-client";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string | string[] }>;
}) {
  const session = await getCachedSession();
  if (!session?.user.id) redirect("/auth");
  const intent = parseManagementIntent((await searchParams).intent);
  if (session.user.onboardingCompleted) {
    redirect(intent === "club" ? "/arena/club?choose=1" : "/arena");
  }
  const saved = roleSchema.safeParse(session.user.role);
  return (
    <OnboardingClient
      key={`${session.user.id}:${intent ?? ""}`}
      accountId={session.user.id}
      initialRole={saved.success ? saved.data : null}
      initialIntent={intent}
    />
  );
}

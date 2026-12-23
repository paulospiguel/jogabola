import { redirect } from "next/navigation";
import { getCachedSession } from "@/lib/get-session";
import { roleSchema } from "@/lib/onboarding";
import { OnboardingClient } from "./_components/onboarding-client";

export default async function OnboardingPage() {
  const session = await getCachedSession();
  if (!session?.user.id) redirect("/auth");
  const saved = roleSchema.safeParse(session.user.role);
  return (
    <OnboardingClient
      key={session.user.id}
      accountId={session.user.id}
      initialRole={saved.success ? saved.data : null}
    />
  );
}

import "./onboarding.css";
import { redirect } from "next/navigation";
import { getCachedSession } from "@/lib/get-session";

export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCachedSession();
  if (session?.user.onboardingCompleted) redirect("/arena");
  return children;
}

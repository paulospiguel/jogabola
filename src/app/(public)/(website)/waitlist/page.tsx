import { isWaitlistPlan } from "@/constants/plans";
import { pageMetadata } from "../_components/site-metadata";

import { WaitlistForm } from "./waitlist-form";

export default async function WaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{
    email?: string | string[];
    plan?: string | string[];
  }>;
}) {
  const { email, plan } = await searchParams;
  return (
    <WaitlistForm
      initialEmail={typeof email === "string" ? email : ""}
      plan={isWaitlistPlan(plan) ? plan : undefined}
    />
  );
}

export const generateMetadata = pageMetadata("waitlist");

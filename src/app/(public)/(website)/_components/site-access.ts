import { cache } from "react";
import { getCachedSession } from "@/lib/get-session";
import { isAppLaunched, isPreLaunchEligible } from "@/lib/launch-gate";

// Navigation hint only. Protected routes independently check the live session.
export const siteAccess = cache(async () => {
  if (isAppLaunched()) return "open" as const;
  const session = await getCachedSession();
  if (session && (await isPreLaunchEligible(session.user.email)))
    return "invited" as const;
  return "limited" as const;
});
export type SiteAccess = Awaited<ReturnType<typeof siteAccess>>;

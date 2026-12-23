import type { SiteAccess } from "./site-access";
export function entryDestination(access: SiteAccess, signedIn: boolean) {
  if (access === "limited" || (access === "invited" && !signedIn))
    return "waitlist";
  return signedIn ? "arena" : "auth";
}

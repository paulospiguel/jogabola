import type { ManagementIntent } from "@/lib/onboarding-continuation";
import type { SiteAccess } from "./site-access";

export function entryDestination(access: SiteAccess, signedIn: boolean) {
  if (access === "limited" || (access === "invited" && !signedIn))
    return "waitlist";
  return signedIn ? "arena" : "auth";
}

export function managementHref(
  destination: ReturnType<typeof entryDestination>,
  intent: ManagementIntent,
) {
  if (destination === "waitlist") return "/waitlist";
  const next = `/onboarding?intent=${intent}`;
  return destination === "auth"
    ? `/auth?next=${encodeURIComponent(next)}`
    : next;
}

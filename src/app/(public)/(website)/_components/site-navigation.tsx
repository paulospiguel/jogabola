"use client";
import { createContext, useContext, useSyncExternalStore } from "react";
import { useSession } from "@/lib/auth-client";
import { entryDestination } from "./entry-destination";
import type { SiteAccess } from "./site-access";

const NavigationContext = createContext<SiteAccess>("limited");
const subscribe = () => () => {};

export function useSiteEntry() {
  const access = useContext(NavigationContext);
  // The shared auth store may resolve before a streamed section hydrates.
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const { data, isPending } = useSession();
  const session = ready ? data : null;
  const destination = entryDestination(access, !!session);
  return {
    session,
    ready,
    isPending: !ready || isPending,
    destination,
    href: `/${destination}` as const,
    limited: destination === "waitlist",
  } as const;
}
export function SiteNavigation({
  value,
  children,
}: {
  value: SiteAccess;
  children: React.ReactNode;
}) {
  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
}

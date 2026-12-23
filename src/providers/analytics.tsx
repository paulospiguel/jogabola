"use client";

import { useClientAsyncInit } from "@statsig/react-bindings";
import type React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type AnalyticsEventClient,
  type AnalyticsLogEvent,
  applyAnalyticsConsent,
  createConsentGatedLogger,
} from "@/lib/analytics-client-gate";
import { AnalyticsLifecycleController } from "@/lib/analytics-lifecycle";
import { startArenaAnalytics } from "@/lib/arena-analytics";
import { useSession } from "@/lib/auth-client";
import { readPreferences } from "@/lib/browser-consent";
import {
  ANALYTICS_CONSENT_CHANGE_EVENT,
  CONSENT_SETTINGS_COOKIE,
  getAnalyticsConsentFromStorageChange,
  scheduleAnalyticsConsentExpiry,
} from "@/lib/consent";

type BrowserStatsigClient = ReturnType<typeof useClientAsyncInit>["client"];
interface AnalyticsContextValue {
  analyticsAllowed: boolean;
  clientReady: boolean;
  logEvent: AnalyticsLogEvent;
}

const AnalyticsConsentContext = createContext<AnalyticsContextValue>({
  analyticsAllowed: false,
  clientReady: false,
  logEvent: () => undefined,
});

export function useAnalytics() {
  return useContext(AnalyticsConsentContext);
}

export function useAnalyticsConsent() {
  return useAnalytics().analyticsAllowed;
}

function StatsigRuntime({
  enabled,
  onClientChange,
  onLifecycleFailure,
  userID,
}: {
  enabled: boolean;
  onClientChange: (client: BrowserStatsigClient | null) => void;
  onLifecycleFailure: () => void;
  userID: string;
}) {
  const { client } = useClientAsyncInit(
    process.env.NEXT_PUBLIC_STATSIG_CLIENT_KEY || "",
    { userID },
    { includeCurrentPageUrlWithEvents: false },
  );
  const [lifecycleState, setLifecycleState] = useState(() => ({
    client,
    controller: new AnalyticsLifecycleController(client),
  }));

  if (lifecycleState.client !== client) {
    setLifecycleState({
      client,
      controller: new AnalyticsLifecycleController(client),
    });
  }

  const lifecycle = useMemo(
    () =>
      lifecycleState.client === client
        ? lifecycleState.controller
        : new AnalyticsLifecycleController(client),
    [client, lifecycleState],
  );

  useEffect(() => {
    onClientChange(client);
    return () => onClientChange(null);
  }, [client, onClientChange]);

  useEffect(() => {
    void lifecycle.transition({ enabled, userID }).catch(() => {
      console.error("[Statsig] Client lifecycle transition failed.");
      onLifecycleFailure();
    });
  }, [enabled, lifecycle, onLifecycleFailure, userID]);

  return null;
}

export default function AnalyticsProvider({
  children,
  themeMode = "standard",
}: {
  children: React.ReactNode;
  themeMode?: import("@/lib/arena-theme").ArenaThemeMode;
}) {
  const pilot = themeMode === "pilot";
  const { data: session, isPending } = useSession();
  const [pilotLog, setPilotLog] = useState<AnalyticsLogEvent | null>(null);
  const stopPilot = useRef<(() => void) | null>(null);
  const [clientReady, setClientReady] = useState(false);
  const [analyticsAllowed, setAnalyticsAllowed] = useState(false);
  const [hasActivatedAnalytics, setHasActivatedAnalytics] = useState(false);
  const consentRef = useRef(false);
  const analyticsClientRef = useRef<AnalyticsEventClient | null>(null);
  const userID = session?.user?.id ?? "anonymous";
  const hasClientKey =
    themeMode === "standard" &&
    Boolean(process.env.NEXT_PUBLIC_STATSIG_CLIENT_KEY);
  const localSession = session?.session.id;
  const signedIn = Boolean(session?.user);
  useLayoutEffect(() => {
    if (!pilot || !analyticsAllowed || isPending || (signedIn && !localSession))
      return;
    const stop = startArenaAnalytics(
      process.env.NEXT_PUBLIC_STATSIG_CLIENT_KEY ?? "",
      () => consentRef.current,
      log => setPilotLog(() => log),
    );
    stopPilot.current = stop;
    return () => {
      stop();
      stopPilot.current = null;
      setPilotLog(null);
    };
  }, [pilot, analyticsAllowed, isPending, localSession, signedIn]);

  const handleClientChange = useCallback(
    (client: BrowserStatsigClient | null) => {
      analyticsClientRef.current = client;
      setClientReady(Boolean(client));
    },
    [],
  );
  const commitConsent = useCallback((allowed: boolean) => {
    if (!allowed) {
      stopPilot.current?.();
      setPilotLog(null);
    }
    applyAnalyticsConsent(consentRef, allowed, setAnalyticsAllowed);
    if (allowed) setHasActivatedAnalytics(true);
  }, []);
  const handleLifecycleFailure = useCallback(() => {
    commitConsent(false);
  }, [commitConsent]);
  const logEvent = useMemo<AnalyticsLogEvent>(
    () => createConsentGatedLogger(consentRef, analyticsClientRef),
    [],
  );

  useEffect(() => {
    let stopExpiryTimer: () => void = () => undefined;

    const scheduleExpiry = () => {
      stopExpiryTimer();
      stopExpiryTimer = scheduleAnalyticsConsentExpiry(
        localStorage.getItem(CONSENT_SETTINGS_COOKIE),
        () => commitConsent(false),
      );
    };
    const syncConsent = () => {
      try {
        commitConsent(readPreferences()?.settings.analytics === true);
        scheduleExpiry();
      } catch {
        stopExpiryTimer();
        commitConsent(false);
      }
    };
    const syncConsentFromAnotherTab = (event: StorageEvent) => {
      const nextConsent = getAnalyticsConsentFromStorageChange(event);
      if (nextConsent !== null) {
        if (!nextConsent) commitConsent(false);
        syncConsent();
      }
    };
    const revalidateVisibleConsent = syncConsent;
    const revalidateWhenVisible = () => {
      if (document.visibilityState === "visible") revalidateVisibleConsent();
    };

    syncConsent();
    window.addEventListener(ANALYTICS_CONSENT_CHANGE_EVENT, syncConsent);
    window.addEventListener("storage", syncConsentFromAnotherTab);
    window.addEventListener("focus", revalidateVisibleConsent);
    document.addEventListener("visibilitychange", revalidateWhenVisible);
    return () => {
      stopExpiryTimer();
      window.removeEventListener(ANALYTICS_CONSENT_CHANGE_EVENT, syncConsent);
      window.removeEventListener("storage", syncConsentFromAnotherTab);
      window.removeEventListener("focus", revalidateVisibleConsent);
      document.removeEventListener("visibilitychange", revalidateWhenVisible);
    };
  }, [commitConsent]);

  const contextValue = useMemo(
    () => ({
      analyticsAllowed,
      clientReady: pilot ? analyticsAllowed && !!pilotLog : clientReady,
      logEvent: pilotLog ?? logEvent,
    }),
    [analyticsAllowed, clientReady, logEvent, pilot, pilotLog],
  );

  return (
    <AnalyticsConsentContext.Provider value={contextValue}>
      {children}
      {hasActivatedAnalytics && hasClientKey ? (
        <StatsigRuntime
          enabled={analyticsAllowed}
          onClientChange={handleClientChange}
          onLifecycleFailure={handleLifecycleFailure}
          userID={userID}
        />
      ) : null}
    </AnalyticsConsentContext.Provider>
  );
}

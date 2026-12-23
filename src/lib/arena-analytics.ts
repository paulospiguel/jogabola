import { StatsigClient } from "@statsig/react-bindings";
import type {
  AnalyticsEventClient,
  AnalyticsLogEvent,
} from "./analytics-client-gate";
import { ARENA_STAGES, ARENA_TASKS } from "./arena-task";
import { getStoredAnalyticsConsent } from "./consent";

const preferences = ["light", "dark", "system"];
const viewports = ["small", "medium", "large"];
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

export function arenaLog(
  client: AnalyticsEventClient,
  allowed: () => boolean,
): AnalyticsLogEvent {
  return (name, value, metadata) => {
    try {
      if (!allowed() || !metadata || typeof value !== "string") return;
      const { task, attempt, theme, preference, viewport } = metadata;
      if (
        !["light", "dark"].includes(theme) ||
        !preferences.includes(preference) ||
        !viewports.includes(viewport)
      )
        return;
      const common = { theme, preference, viewport };
      if (
        name === "arena_task" &&
        ARENA_TASKS.some(item => item === task) &&
        ARENA_STAGES.some(stage => stage === value) &&
        uuid.test(attempt)
      ) {
        void Promise.resolve(
          client.logEvent(name, value, { ...common, task, attempt }),
        ).catch(() => {});
      } else if (
        name === "arena_theme_changed" &&
        preferences.includes(value) &&
        value !== preference
      ) {
        void Promise.resolve(client.logEvent(name, value, common)).catch(
          () => {},
        );
      }
    } catch {
      // Optional telemetry cannot block a choice or mutation.
    }
  };
}

// A new in-memory client per consent and account boundary. Never pass the local account key.
export function startArenaAnalytics(
  key: string,
  allowed: () => boolean,
  publish: (log: AnalyticsLogEvent) => void,
) {
  let active = true;
  const permitted = () =>
    active && allowed() && getStoredAnalyticsConsent(window.localStorage);
  let client: StatsigClient | undefined;
  const stop = () => {
    if (!active) return;
    active = false;
    try {
      client?.updateRuntimeOptions({ loggingEnabled: "disabled" });
      void client?.shutdown().catch(() => {});
    } catch {
      // No pending events may be sent by this instance after revocation.
    }
  };
  try {
    if (!key || !permitted()) return stop;
    const instance = new StatsigClient(
      key,
      { userID: crypto.randomUUID() },
      {
        disableStableID: true,
        disableStorage: true,
        enableCookies: false,
        initialSessionID: crypto.randomUUID(),
        includeCurrentPageUrlWithEvents: false,
        networkConfig: {
          networkOverrideFunc: async (url, args) => {
            if (!permitted()) throw new Error("Analytics disabled");
            return fetch(url, {
              ...args,
              credentials: "omit",
              referrerPolicy: "no-referrer",
            });
          },
        },
      },
    );
    client = instance;
    void instance
      .initializeAsync()
      .then(result => {
        if (!result.success || !permitted()) return stop();
        publish(arenaLog(instance, permitted));
      })
      .catch(stop);
  } catch {
    stop();
  }
  return stop;
}

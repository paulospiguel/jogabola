"use client";

import { useEffect, useRef } from "react";
import {
  type ArenaStage,
  type ArenaTask,
  createTaskTracker,
} from "@/lib/arena-task";
import { useAnalytics } from "@/providers/analytics";
import { useArenaTheme } from "@/providers/arena-theme";

export function useArenaTask(
  task: ArenaTask,
  scope?: number | string,
  eligible = true,
) {
  const { enabled, effectiveTheme, preference } = useArenaTheme();
  const { analyticsAllowed, clientReady, logEvent } = useAnalytics();
  const tracker = useRef(createTaskTracker());

  function record(stage: ArenaStage) {
    tracker.current.record(
      stage,
      eligible && enabled && analyticsAllowed && clientReady,
      () => {
        logEvent("arena_task", stage, {
          task,
          theme:
            effectiveTheme ??
            document.documentElement.dataset.arenaTheme ??
            "unknown",
          preference,
          viewport: window.innerWidth < 768 ? "small" : "large",
        });
      },
    );
  }

  const currentScope = useRef(scope);
  useEffect(() => {
    if (currentScope.current !== scope || !analyticsAllowed || !enabled) {
      tracker.current.reset();
      currentScope.current = scope;
    }
    record("started");
  });
  return record;
}

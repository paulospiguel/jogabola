"use client";

import { useLayoutEffect, useMemo } from "react";
import {
  type ArenaStage,
  type ArenaTask,
  createTaskTracker,
  viewportClass,
} from "@/lib/arena-task";
import { useAnalytics } from "@/providers/analytics";
import { useArenaTheme } from "@/providers/arena-theme";

export function useArenaTask(
  task: ArenaTask,
  scope?: number | string,
  eligible = true,
  startOnAction = false,
) {
  const { enabled, effectiveTheme, preference } = useArenaTheme();
  const { analyticsAllowed, clientReady, logEvent } = useAnalytics();
  const allowed = eligible && enabled && analyticsAllowed && clientReady;
  // Old requests keep their own inactive tracker after a route, session or consent change.
  const session = useMemo(
    () => ({
      active: false,
      scope,
      task,
      allowed,
      logEvent,
      tracker: createTaskTracker(),
    }),
    [scope, task, allowed, logEvent],
  );
  useLayoutEffect(() => {
    session.active = true;
    return () => {
      session.active = false;
    };
  }, [session]);
  function record(stage: ArenaStage) {
    if (!session.active || !session.allowed) return;
    session.tracker.record(stage, true, attempt => {
      const theme =
        effectiveTheme ?? document.documentElement.dataset.arenaTheme;
      if (!theme) return;
      session.logEvent("arena_task", stage, {
        task,
        attempt,
        theme,
        preference,
        viewport: viewportClass(window.innerWidth),
      });
    });
  }
  useLayoutEffect(() => {
    if (!startOnAction) record("started");
  });
  return (stage: Exclude<ArenaStage, "started">) => {
    if (stage === "first_action" && session.active && session.allowed) {
      if (task === "dashboard") session.tracker.restartIfCompleted();
      record("started");
    }
    record(stage);
  };
}

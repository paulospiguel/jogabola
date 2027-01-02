"use client";

import { useEffect } from "react";
import { markTouch, passSelection, prefersReducedMotion } from "./field-motion";

const SELECTED = ["aria-pressed", "aria-current", "aria-selected"];
const PRIMARY =
  ".bg-arena-primary,.jb-action-primary,.fixture-primary,.pay-main,.pitch-cta";

function isOn(value: string | null) {
  return value !== null && value !== "false";
}

/**
 * Watches the accessible state of every option group, so any existing or future
 * group gets the selection pass without its own animation code. Also returns
 * keyboard focus to buttons that were disabled while busy.
 */
export function FieldGestures() {
  useEffect(() => {
    // A busy button is disabled, which drops keyboard focus one step later.
    let busy: HTMLElement | null = null;
    const focusKeeper = new MutationObserver(records => {
      for (const { target } of records) {
        if (!(target instanceof HTMLButtonElement)) continue;
        if (target.getAttribute("aria-busy") === "true") {
          if (document.activeElement === target) busy = target;
        } else if (target === busy) {
          busy = null;
          // Leave the focus alone when the user or the app moved it.
          if (document.activeElement === document.body && !target.disabled)
            target.focus({ preventScroll: true });
        }
      }
    });
    focusKeeper.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-busy"],
    });

    const observer = new MutationObserver(records => {
      const changed = new Map<
        string,
        { on: Set<Element>; off: Set<Element> }
      >();
      for (const { target, attributeName, oldValue } of records) {
        if (!attributeName || !(target instanceof HTMLElement)) continue;
        const now = isOn(target.getAttribute(attributeName));
        if (now === isOn(oldValue)) continue;
        const entry = changed.get(attributeName) ?? {
          on: new Set<Element>(),
          off: new Set<Element>(),
        };
        entry[now ? "on" : "off"].add(target);
        changed.set(attributeName, entry);
      }
      if (!changed.size || prefersReducedMotion()) return;
      for (const [attribute, { on, off }] of changed) {
        // Several options at once is a reset, not a pass.
        if (on.size > 3) continue;
        for (const to of on)
          for (const from of off) passSelection(from, to, attribute);
      }
    });
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeOldValue: true,
      attributeFilter: SELECTED,
    });

    function touch(event: PointerEvent) {
      if (event.button || !(event.target instanceof Element)) return;
      const control = event.target.closest<HTMLElement>(
        "button:not(:disabled),a[href]",
      );
      if (!control?.matches(PRIMARY) || prefersReducedMotion()) return;
      markTouch(event.clientX, event.clientY, getComputedStyle(control).color);
    }
    document.addEventListener("pointerdown", touch, { passive: true });
    return () => {
      focusKeeper.disconnect();
      observer.disconnect();
      document.removeEventListener("pointerdown", touch);
    };
  }, []);
  return null;
}

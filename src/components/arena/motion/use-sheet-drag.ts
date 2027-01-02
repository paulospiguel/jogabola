import { useRef } from "react";
import { prefersReducedMotion } from "./field-motion";

const DISMISS_AT = 90;

/** Drag the grip or the title down to dismiss. Escape and close still work. */
export function useSheetDrag(onClose: () => void, enabled: boolean) {
  const panel = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);

  function settle(distance: number) {
    const node = panel.current;
    if (!node) return;
    node.style.transform = "";
    if (distance && !prefersReducedMotion())
      node.animate(
        [{ transform: `translateY(${distance}px)` }, { transform: "none" }],
        { duration: 260, easing: "cubic-bezier(.22,1.45,.38,1)" },
      );
  }
  const distanceTo = (y: number) =>
    start.current === null ? 0 : Math.max(0, y - start.current);

  function release(event: React.PointerEvent) {
    if (start.current === null) return;
    const distance = distanceTo(event.clientY);
    start.current = null;
    if (event.type !== "pointerup" || distance <= DISMISS_AT)
      return settle(distance);
    onClose();
    // The parent may keep the sheet open, e.g. while saving.
    requestAnimationFrame(() => {
      if (panel.current?.isConnected) settle(distance);
    });
  }

  return {
    panel,
    handle: {
      onPointerDown(event: React.PointerEvent) {
        if (
          !enabled ||
          event.button ||
          (event.target as Element).closest("button,a,input")
        )
          return;
        start.current = event.clientY;
        event.currentTarget.setPointerCapture(event.pointerId);
      },
      onPointerMove(event: React.PointerEvent) {
        if (start.current === null || !panel.current) return;
        const distance = distanceTo(event.clientY);
        panel.current.style.transform = distance
          ? `translateY(${distance}px)`
          : "";
      },
      onPointerUp: release,
      onPointerCancel: release,
    },
  };
}

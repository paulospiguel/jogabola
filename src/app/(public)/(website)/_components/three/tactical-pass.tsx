"use client";
import { useEffect, useId, useRef } from "react";

// Keep the stroke in the photo's coordinate system even when the frame is cropped.
export function TacticalPass({
  route,
  height,
  originMarker = "cross",
}: {
  route: string;
  height: number;
  originMarker?: "cross" | "dot";
}) {
  const id = useId().replaceAll(":", "");
  const path = useRef<SVGPathElement>(null);
  useEffect(() => {
    const line = path.current;
    const host = line?.ownerSVGElement?.parentElement;
    if (!host || !line) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false,
      stopped = false,
      pending = false,
      played = false;
    let dispose: (() => void) | undefined;
    async function sync() {
      if (reduce.matches || !visible) {
        dispose?.();
        return;
      }
      if (played || pending || !host || !line) return;
      pending = true;
      try {
        const { playPass } = await import("./play-pass");
        if (stopped || reduce.matches || !visible) return;
        played = true;
        dispose = playPass(host, line, height);
      } catch {
        // The complete SVG is also the fallback when WebGL is unavailable.
      } finally {
        pending = false;
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      void sync();
    });
    observer.observe(host);
    reduce.addEventListener("change", sync);
    return () => {
      stopped = true;
      observer.disconnect();
      reduce.removeEventListener("change", sync);
      dispose?.();
    };
  }, [height]);
  return (
    <svg
      viewBox={`0 0 390 ${height}`}
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <defs>
        <mask id={`${id}trail`}>
          <path
            d={route}
            stroke="white"
            strokeWidth="26"
            pathLength="1"
            strokeDasharray="1"
          />
        </mask>
        <marker
          id={`${id}start`}
          markerUnits="userSpaceOnUse"
          markerWidth="14"
          markerHeight="14"
          refX="7"
          refY="7"
        >
          {originMarker === "dot" ? (
            <circle cx="7" cy="7" r="3" fill="currentColor" stroke="none" />
          ) : (
            <path d="M2 2l10 10M2 12L12 2" />
          )}
        </marker>
        <marker
          id={`${id}end`}
          markerUnits="userSpaceOnUse"
          markerWidth="14"
          markerHeight="16"
          refX="11"
          refY="8"
          orient="auto"
        >
          <path d="M4 2l7 6-7 6" />
        </marker>
      </defs>
      <path
        ref={path}
        mask={`url(#${id}trail)`}
        d={route}
        strokeDasharray="6 6"
        markerStart={`url(#${id}start)`}
        markerEnd={`url(#${id}end)`}
      />
    </svg>
  );
}

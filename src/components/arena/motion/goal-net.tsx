"use client";

import { useEffect, useRef } from "react";
import { BALL_PATCH, BALL_SEAMS, prefersReducedMotion } from "./field-motion";
import { goalFrame, netPath } from "./net-path";

const DURATION = 760;
const RESTING_NET = netPath(0);
const RESTING_BALL = "translate(138 58)";

/** Achievements only. Decorative: the surrounding text announces the result. */
export function GoalNet({ className }: { className?: string }) {
  const net = useRef<SVGPathElement>(null);
  const ball = useRef<SVGGElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let frame = 0;
    let start: number | undefined;
    function step(now: number) {
      start ??= now;
      const progress = Math.min(1, (now - start) / DURATION);
      const { x, y, spin, force } = goalFrame(progress);
      net.current?.setAttribute("d", netPath(force));
      ball.current?.setAttribute(
        "transform",
        `translate(${x} ${y}) rotate(${spin} 12 12)`,
      );
      if (progress < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 130"
      className={className ? `goal-net ${className}` : "goal-net"}
      fill="none"
    >
      <path
        ref={net}
        d={RESTING_NET}
        stroke="currentColor"
        strokeOpacity=".5"
      />
      <path d="M1 129V4h298v125" stroke="currentColor" strokeWidth="4" />
      <g ref={ball} transform={RESTING_BALL}>
        <circle
          cx="12"
          cy="12"
          r="11"
          fill="#fff"
          stroke="#08120e"
          strokeWidth="1.5"
        />
        <path d={BALL_PATCH} fill="#08120e" />
        <path d={BALL_SEAMS} stroke="#08120e" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

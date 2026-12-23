"use client";
import { useEffect, useRef } from "react";

export function MatchBall() {
  const node = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = node.current;
    if (!el) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let pending = false;
    let disposed = false;
    let scene:
      | ReturnType<typeof import("./render-ball").createBall>
      | undefined;
    async function sync() {
      if (motion.matches || !visible) {
        scene?.stop();
        return;
      }
      if (scene) {
        scene.start();
        return;
      }
      if (pending || !el) return;
      pending = true;
      try {
        const { createBall } = await import("./render-ball");
        if (disposed) return;
        if (!visible || motion.matches) {
          pending = false;
          return;
        }
        scene = createBall(el);
        if (visible && !motion.matches) scene.start();
      } catch {
        // The decorative SVG remains available without WebGL.
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        void sync();
      },
      { rootMargin: "150px" },
    );
    observer.observe(el);
    motion.addEventListener("change", sync);
    return () => {
      disposed = true;
      observer.disconnect();
      motion.removeEventListener("change", sync);
      scene?.dispose();
    };
  }, []);
  return (
    <div ref={node} className="game-ball" aria-hidden="true">
      <svg aria-hidden="true" viewBox="0 0 140 140">
        <defs>
          <radialGradient id="leather" cx="70%" cy="24%" r="80%">
            <stop stopColor="white" />
            <stop offset=".7" stopColor="#eaebe4" />
            <stop offset="1" stopColor="#889487" />
          </radialGradient>
        </defs>
        <circle cx="70" cy="70" r="63" stroke="#afbbac" fill="url(#leather)" />
        <path
          fill="#124838"
          d="M44 60L71 40 95 59 86 87 54 88ZM10 54L28 46 27 75 13 84ZM49 11L70 20 94 12Q74 2 49 11M110 31L115 54 132 62Q130 43 110 31M103 101L122 98Q115 118 89 128ZM26 112L39 102 66 122 59 132Q37 126 26 112"
        />
        <path
          stroke="#647568"
          fill="none"
          d="M71 41V19M45 60L27 56M94 59L116 53M85 86L104 102M54 88L39 103"
        />
      </svg>
    </div>
  );
}

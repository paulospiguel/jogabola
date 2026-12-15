"use client";

import { gsap } from "gsap";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

gsap.registerPlugin(InertiaPlugin);

const throttleMouse = (func: (event: MouseEvent) => void, limit: number) => {
  let lastCall = 0;
  return (event: MouseEvent) => {
    const now = performance.now();
    if (now - lastCall >= limit) {
      lastCall = now;
      func(event);
    }
  };
};

interface Dot {
  cx: number;
  cy: number;
  xOffset: number;
  yOffset: number;
  _inertiaApplied: boolean;
}

export interface DotGridProps {
  dotSize?: number;
  gap?: number;
  baseColor?: string;
  activeColor?: string;
  proximity?: number;
  speedTrigger?: number;
  shockRadius?: number;
  shockStrength?: number;
  maxSpeed?: number;
  resistance?: number;
  returnDuration?: number;
  className?: string;
  style?: React.CSSProperties;
}

function hexToRgb(hex: string) {
  const m = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
  if (!m) return { r: 0, g: 0, b: 0 };
  return {
    r: Number.parseInt(m[1], 16),
    g: Number.parseInt(m[2], 16),
    b: Number.parseInt(m[3], 16),
  };
}

export function DotGrid({
  dotSize = 4,
  gap = 24,
  baseColor = "#263244",
  activeColor = "#7CFF4F",
  proximity = 150,
  speedTrigger = 100,
  shockRadius = 250,
  shockStrength = 5,
  maxSpeed = 5000,
  resistance = 750,
  returnDuration = 1.5,
  className = "",
  style,
}: DotGridProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dotsRef = useRef<Dot[]>([]);
  const rafIdRef = useRef<number | null>(null);
  const pointerActiveRef = useRef(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const pointerRef = useRef({
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    speed: 0,
    lastTime: 0,
    lastX: 0,
    lastY: 0,
  });

  const baseRgb = useMemo(() => hexToRgb(baseColor), [baseColor]);
  const activeRgb = useMemo(() => hexToRgb(activeColor), [activeColor]);

  const circlePath = useMemo(() => {
    if (typeof window === "undefined" || !window.Path2D) return null;

    const p = new Path2D();
    p.arc(0, 0, dotSize / 2, 0, Math.PI * 2);
    return p;
  }, [dotSize]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const drawFrame = useCallback(() => {
    if (!circlePath) return false;
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;

    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    const { x: px, y: py } = pointerRef.current;
    const proxSq = proximity * proximity;
    let hasMotion = false;

    for (const dot of dotsRef.current) {
      if (
        dot._inertiaApplied ||
        Math.abs(dot.xOffset) > 0.05 ||
        Math.abs(dot.yOffset) > 0.05
      ) {
        hasMotion = true;
      }

      const ox = dot.cx + dot.xOffset;
      const oy = dot.cy + dot.yOffset;
      let fillStyle = baseColor;

      if (!reducedMotion && pointerActiveRef.current) {
        const dx = dot.cx - px;
        const dy = dot.cy - py;
        const dsq = dx * dx + dy * dy;
        if (dsq <= proxSq) {
          const dist = Math.sqrt(dsq);
          const t = 1 - dist / proximity;
          const r = Math.round(baseRgb.r + (activeRgb.r - baseRgb.r) * t);
          const g = Math.round(baseRgb.g + (activeRgb.g - baseRgb.g) * t);
          const b = Math.round(baseRgb.b + (activeRgb.b - baseRgb.b) * t);
          fillStyle = `rgb(${r},${g},${b})`;
        }
      }

      ctx.save();
      ctx.translate(ox, oy);
      ctx.fillStyle = fillStyle;
      ctx.globalAlpha = 0.78;
      ctx.fill(circlePath);
      ctx.restore();
    }

    return hasMotion;
  }, [activeRgb, baseColor, baseRgb, circlePath, proximity, reducedMotion]);

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const scheduleDraw = useCallback(() => {
    if (reducedMotion) {
      stopLoop();
      drawFrame();
      return;
    }
    if (rafIdRef.current !== null) return;

    const tick = () => {
      rafIdRef.current = null;
      const hasMotion = drawFrame();
      // Keep running only while dots are rebounding; idle hover renders on mousemove.
      if (hasMotion && !document.hidden) {
        rafIdRef.current = requestAnimationFrame(tick);
      }
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, [drawFrame, reducedMotion, stopLoop]);

  const buildGrid = useCallback(() => {
    const wrap = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const { width, height } = wrap.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const cols = Math.floor((width + gap) / (dotSize + gap));
    const rows = Math.floor((height + gap) / (dotSize + gap));
    const cell = dotSize + gap;
    const gridW = cell * cols - gap;
    const gridH = cell * rows - gap;
    const startX = (width - gridW) / 2 + dotSize / 2;
    const startY = (height - gridH) / 2 + dotSize / 2;

    const dots: Dot[] = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        dots.push({
          cx: startX + x * cell,
          cy: startY + y * cell,
          xOffset: 0,
          yOffset: 0,
          _inertiaApplied: false,
        });
      }
    }
    for (const dot of dotsRef.current) {
      gsap.killTweensOf(dot);
    }
    dotsRef.current = dots;
    drawFrame();
  }, [dotSize, drawFrame, gap]);

  useEffect(() => {
    buildGrid();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(buildGrid);
      if (wrapperRef.current) ro.observe(wrapperRef.current);
    } else {
      window.addEventListener("resize", buildGrid);
    }
    return () => {
      if (ro) ro.disconnect();
      else window.removeEventListener("resize", buildGrid);
      stopLoop();
    };
  }, [buildGrid, stopLoop]);

  useEffect(() => {
    if (reducedMotion) {
      stopLoop();
      pointerActiveRef.current = false;
      pointerRef.current.x = -9999;
      pointerRef.current.y = -9999;
      for (const dot of dotsRef.current) {
        gsap.killTweensOf(dot);
        dot.xOffset = 0;
        dot.yOffset = 0;
        dot._inertiaApplied = false;
      }
      drawFrame();
      return;
    }

    const onMove = (event: MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const now = performance.now();
      const pr = pointerRef.current;
      const dt = pr.lastTime ? now - pr.lastTime : 16;
      const dx = event.clientX - pr.lastX;
      const dy = event.clientY - pr.lastY;
      let vx = (dx / dt) * 1000;
      let vy = (dy / dt) * 1000;
      let speed = Math.hypot(vx, vy);

      if (speed > maxSpeed) {
        const scale = maxSpeed / speed;
        vx *= scale;
        vy *= scale;
        speed = maxSpeed;
      }

      pr.lastTime = now;
      pr.lastX = event.clientX;
      pr.lastY = event.clientY;
      pr.vx = vx;
      pr.vy = vy;
      pr.speed = speed;

      const rect = canvas.getBoundingClientRect();
      pr.x = event.clientX - rect.left;
      pr.y = event.clientY - rect.top;
      pointerActiveRef.current = true;

      for (const dot of dotsRef.current) {
        const dist = Math.hypot(dot.cx - pr.x, dot.cy - pr.y);
        if (speed > speedTrigger && dist < proximity && !dot._inertiaApplied) {
          dot._inertiaApplied = true;
          gsap.killTweensOf(dot);
          const pushX = dot.cx - pr.x + vx * 0.005;
          const pushY = dot.cy - pr.y + vy * 0.005;
          gsap.to(dot, {
            inertia: { xOffset: pushX, yOffset: pushY, resistance },
            onComplete: () => {
              gsap.to(dot, {
                xOffset: 0,
                yOffset: 0,
                duration: returnDuration,
                ease: "elastic.out(1,0.75)",
                onComplete: () => {
                  dot._inertiaApplied = false;
                  scheduleDraw();
                },
              });
            },
          });
        }
      }

      scheduleDraw();
    };

    const onClick = (event: MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const cx = event.clientX - rect.left;
      const cy = event.clientY - rect.top;

      for (const dot of dotsRef.current) {
        const dist = Math.hypot(dot.cx - cx, dot.cy - cy);
        if (dist < shockRadius && !dot._inertiaApplied) {
          dot._inertiaApplied = true;
          gsap.killTweensOf(dot);
          const falloff = Math.max(0, 1 - dist / shockRadius);
          const pushX = (dot.cx - cx) * shockStrength * falloff;
          const pushY = (dot.cy - cy) * shockStrength * falloff;
          gsap.to(dot, {
            inertia: { xOffset: pushX, yOffset: pushY, resistance },
            onComplete: () => {
              gsap.to(dot, {
                xOffset: 0,
                yOffset: 0,
                duration: returnDuration,
                ease: "elastic.out(1,0.75)",
                onComplete: () => {
                  dot._inertiaApplied = false;
                  scheduleDraw();
                },
              });
            },
          });
        }
      }

      scheduleDraw();
    };

    const onPointerLeave = () => {
      pointerActiveRef.current = false;
      pointerRef.current.x = -9999;
      pointerRef.current.y = -9999;
      scheduleDraw();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        drawFrame();
      }
    };

    const throttledMove = throttleMouse(onMove, 50);
    window.addEventListener("mousemove", throttledMove, { passive: true });
    window.addEventListener("click", onClick);
    document.addEventListener("mouseleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("mousemove", throttledMove);
      window.removeEventListener("click", onClick);
      document.removeEventListener("mouseleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      for (const dot of dotsRef.current) {
        gsap.killTweensOf(dot);
      }
      stopLoop();
    };
  }, [
    drawFrame,
    maxSpeed,
    proximity,
    reducedMotion,
    resistance,
    returnDuration,
    scheduleDraw,
    shockRadius,
    shockStrength,
    speedTrigger,
    stopLoop,
  ]);

  return (
    <section
      aria-hidden="true"
      className={`relative flex h-full w-full items-center justify-center ${className}`}
      style={style}
    >
      <div className="relative h-full w-full" ref={wrapperRef}>
        <canvas
          className="pointer-events-none absolute inset-0 h-full w-full"
          ref={canvasRef}
        />
      </div>
    </section>
  );
}

export default DotGrid;

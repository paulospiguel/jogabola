"use client";
import { useEffect, useRef } from "react";

// Share the photograph's viewBox so the pass stays anchored at every crop.
export function TacticalPitchCanvas() {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const camera = svg.current?.parentElement;
    if (!camera) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    function paint() {
      raf = 0;
      const distance = Math.min(window.scrollY, window.innerHeight);
      camera?.style.setProperty(
        "--travel",
        `${Math.max(0, distance * 0.092)}px`,
      );
    }
    function scroll() {
      if (!raf) raf = requestAnimationFrame(paint);
    }
    function sync() {
      window.removeEventListener("scroll", scroll);
      cancelAnimationFrame(raf);
      raf = 0;
      camera?.style.removeProperty("--travel");
      if (!media.matches) {
        window.addEventListener("scroll", scroll, { passive: true });
        paint();
      }
    }
    sync();
    media.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", scroll);
      media.removeEventListener("change", sync);
    };
  }, []);
  return (
    <>
      <svg
        ref={svg}
        className="game-mobile-pass"
        viewBox="0 0 390 390"
        aria-hidden="true"
        fill="none"
        strokeLinecap="round"
        strokeWidth="2.4"
        stroke="currentColor"
      >
        <path d="M272 191l16 8m-4-12-9 16" />
        <path strokeDasharray="8 8" d="M290 201Q323 218 340 248" />
        <path d="M329 245l12 5 1-13" />
      </svg>
      <svg
        className="game-wide-pass"
        aria-hidden="true"
        viewBox="0 0 954 537"
        fill="none"
        strokeLinecap="round"
        strokeWidth="2.8"
        stroke="currentColor"
      >
        <path d="M624 132l19 11m-4-16-11 20" />
        <path strokeDasharray="10 10" d="M644 148 Q701 188 732 259" />
        <path d="M717 254l16 7 3-17" />
      </svg>
    </>
  );
}

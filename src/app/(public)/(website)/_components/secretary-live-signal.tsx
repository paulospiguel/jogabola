"use client";

import { useEffect, useRef } from "react";

const SIDES = [-1, 1] as const;
const STRANDS = [-2, -1, 0, 1, 2] as const;
const DOTS = [0, 1, 2, 3, 4, 5] as const;
const PANELS = [0, 72, 144, 216, 288] as const;
const WAVES = SIDES.flatMap(side => STRANDS.map(strand => ({ side, strand })));

/** Runs from -300 to 300. The amplitude fades at the ball, so strands plug in. */
function height(x: number, strand: number, time: number, energy: number) {
  const distance = (Math.abs(x) - 46) / 254;
  const fade = Math.min(1, distance * 2.4);
  const swell =
    (24 + strand * 5) * Math.sin(x * 0.034 - time * 2.1 + strand * 0.22) +
    7 * Math.sin(x * 0.013 - time * 1.2 + strand * 0.5);
  return fade * (1 + energy * 0.45) * swell + strand * 3 * (1 - fade);
}

function wave(side: number, strand: number, time = 0, energy = 0) {
  let path = "";
  for (let x = 46; x <= 302; x += 8)
    path += `${path ? "L" : "M"}${side * x} ${height(side * x, strand, time, energy).toFixed(1)}`;
  return path;
}

function dot(index: number, time = 0, energy = 0) {
  const x = -300 + ((time * 0.17 + index / DOTS.length) % 1) * 600;
  const outside = Math.abs(x) > 46;
  return {
    cx: x.toFixed(1),
    cy: (outside ? height(x, 0, time, energy) : 0).toFixed(1),
    opacity: (outside ? Math.min(1, (300 - Math.abs(x)) / 50) : 0).toFixed(2),
  };
}

/**
 * The Secretary is always on: replies flow in from the left and drafts flow out
 * to the right. It animates whenever it is on screen and does no work off it.
 * Each new `pulse` value gives the ball a short burst of energy.
 */
export function SecretaryLiveSignal({ pulse }: { pulse: number }) {
  const root = useRef<SVGSVGElement>(null);
  const energy = useRef(0);

  useEffect(() => {
    energy.current = pulse > 0 ? 1 : 0;
  }, [pulse]);

  useEffect(() => {
    const svg = root.current;
    if (!svg || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const waves = svg.querySelectorAll(".wv");
    const dots = svg.querySelectorAll(".dot");
    const ball = svg.querySelector(".bl");
    const halo = svg.querySelector(".halo");
    const core = svg.querySelector(".core");
    let time = 0;
    let last = 0;
    let frame = 0;

    function draw() {
      const force = energy.current;
      waves.forEach((path, index) => {
        const { side, strand } = WAVES[index];
        path.setAttribute("d", wave(side, strand, time, force));
      });
      dots.forEach((circle, index) => {
        const next = dot(index, time, force);
        circle.setAttribute("cx", next.cx);
        circle.setAttribute("cy", next.cy);
        circle.setAttribute("opacity", next.opacity);
      });
      const breath = Math.sin(time * 1.8);
      ball?.setAttribute("transform", `rotate(${(time * 16) % 360})`);
      halo?.setAttribute(
        "transform",
        `rotate(${(-time * 9) % 360}) scale(${1 + 0.035 * breath + force * 0.08})`,
      );
      halo?.setAttribute("opacity", String(0.6 + 0.25 * breath));
      core?.setAttribute(
        "fill-opacity",
        String(0.32 + 0.18 * breath + force * 0.35),
      );
    }

    function tick(now: number) {
      const elapsed = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      energy.current *= Math.exp(-elapsed * 1.5);
      time += elapsed * (1 + energy.current * 2.6);
      draw();
      frame = requestAnimationFrame(tick);
    }

    const observer = new IntersectionObserver(entries => {
      cancelAnimationFrame(frame);
      if (!entries.at(-1)?.isIntersecting) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    });
    observer.observe(svg);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <svg
      ref={root}
      className="sig"
      viewBox="-300 -62 600 124"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      {WAVES.map(({ side, strand }) => (
        <path
          key={`${side}:${strand}`}
          className="wv"
          d={wave(side, strand)}
          opacity={strand ? 0.35 : 1}
          strokeWidth={strand ? 1 : 1.6}
        />
      ))}
      {DOTS.map(index => (
        <circle
          key={index}
          className="dot"
          r="3.2"
          fill="#fff"
          stroke="none"
          {...dot(index)}
        />
      ))}
      <circle className="halo" r="54" strokeDasharray="1 6" strokeWidth="2" />
      <g className="bl">
        <circle r="42" fill="#062522" strokeWidth="2" />
        {PANELS.map(angle => (
          <path
            key={angle}
            transform={`rotate(${angle})`}
            d="M0-17V-31L-13-36M0-31 13-36"
            strokeWidth="1.6"
          />
        ))}
        <path
          className="core"
          d="M0-17 16-5 10 14H-10L-16-5Z"
          fill="currentColor"
          fillOpacity="0.32"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}

import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

/**
 * JogaBola icon family — original, drawn on a 24px grid.
 *
 * Language: 1.75 round stroke + one soft "kit" accent per icon (a tinted
 * fill or a faint secondary stroke). The accent always uses currentColor, so
 * an icon inherits state colour from its parent and keeps contrast.
 */

type Dot = readonly [cx: number, cy: number, r: number];

interface IconShape {
  /** Primary outline, full opacity. */
  main: readonly string[];
  /** Tinted fill accent (reads as the "kit colour" of the icon). */
  fill?: readonly string[];
  /** Faint secondary strokes (net, lines, stitching). */
  soft?: readonly string[];
  /** Solid dots at full opacity. */
  dots?: readonly Dot[];
}

export const JB_ICONS = {
  ball: {
    main: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z"],
    fill: ["M12 9l2.85 2.07-1.09 3.36h-3.52L9.15 11.07z"],
    soft: [
      "M12 9V3.4M14.85 11.07l5.6-1.9M13.76 14.43l3.5 4.7M10.24 14.43l-3.5 4.7M9.15 11.07l-5.6-1.9",
    ],
  },
  boot: {
    main: [
      "M3 5.5v11A2.5 2.5 0 0 0 5.5 19h13a2 2 0 0 0 2-2c0-2-1.7-3.3-3.8-3.8L13 12.4 11 9.2 8.2 8.6 6.4 5.5z",
    ],
    fill: ["M3 5.5 6.4 5.5 8.2 8.6 11 9.2 13 12.4 3 12.4z"],
    soft: ["M9.2 13.6l1.5-1M11.6 14.2l1.4-.9"],
    dots: [
      [6.5, 21, 0.9],
      [11.5, 21, 0.9],
      [17, 21, 0.9],
    ],
  },
  whistle: {
    main: [
      "M9.5 8.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z",
      "M13.8 11.2 21 8.4v4.6l-4.9 1.2",
      "M7.5 9 6.6 4.5h3.2",
    ],
    fill: ["M9.5 8.5a5.5 5.5 0 0 1 4.3 2.7l-1 3.3-3.3.5z"],
    dots: [[9.5, 14, 1.5]],
  },
  pitch: {
    main: [
      "M4.5 5h15A2 2 0 0 1 21.5 7v10a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z",
      "M12 5v14",
      "M2.5 9.5H6v5H2.5M21.5 9.5H18v5h3.5",
    ],
    fill: ["M12 9.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z"],
  },
  goal: {
    main: ["M3 19V8.5C3 7.7 3.7 7 4.5 7h15c.8 0 1.5.7 1.5 1.5V19"],
    fill: ["M3 7h18v3H3z"],
    soft: ["M3 12.5h18M3 16h18M8 7v12M12 7v12M16 7v12"],
  },
  armband: {
    main: [
      "M4.2 8.3c0-.9.7-1.6 1.6-1.6h12.4c.9 0 1.6.7 1.6 1.6v7.4c0 .9-.7 1.6-1.6 1.6H5.8c-.9 0-1.6-.7-1.6-1.6z",
      "M14 10.2a2.5 2.5 0 1 0 0 3.6",
    ],
    fill: ["M4.2 8.3c0-.9.7-1.6 1.6-1.6H8v10.6H5.8c-.9 0-1.6-.7-1.6-1.6z"],
  },
  glove: {
    main: [
      "M7.2 11.2V6.6a1.2 1.2 0 0 1 2.4 0V10",
      "M9.6 10V5a1.2 1.2 0 0 1 2.4 0v5",
      "M12 10V5.4a1.2 1.2 0 0 1 2.4 0V10.6",
      "M14.4 10.6V7.8a1.2 1.2 0 0 1 2.4 0v5.9c0 3.6-2.1 6.2-5.6 6.2-2.6 0-4-1.3-5-3.1l-1.5-2.7c-.5-.9.4-1.9 1.3-1.5l1.6.9",
    ],
    fill: ["M6.4 20.6h9.2v2H6.4z"],
    soft: ["M9.4 15.2h4.2"],
  },
  tactics: {
    main: [
      "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
      "M6.3 7.3l3 3M9.3 7.3l-3 3",
      "M16.5 7a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z",
    ],
    fill: ["M16.5 7a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z"],
    soft: ["M7 16.2c3.2.2 5.6-.8 8-3.2", "M13.7 12.4l1.5.5-.4 1.5"],
  },
  secretary: {
    main: [
      "M7.2 4.5H6.5A1.5 1.5 0 0 0 5 6v13.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5h-.7",
      "M9.4 4.5V4a1.5 1.5 0 0 1 1.5-1.5h2.2A1.5 1.5 0 0 1 14.6 4v.5a.5.5 0 0 1-.5.5H9.9a.5.5 0 0 1-.5-.5z",
      "M8.6 18h4",
    ],
    fill: [
      "M12 8.6l1.15 2.85 2.85 1.15-2.85 1.15L12 16.6l-1.15-2.85L8 12.6l2.85-1.15z",
    ],
  },
  racha: {
    main: [
      "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z",
      "M15.2 9.2a3.7 3.7 0 1 0 0 5.6",
      "M8.3 11h5M8.3 13h5",
    ],
    fill: ["M12 3.5a8.5 8.5 0 0 0 0 17z"],
  },
  callup: {
    main: [
      "M3.5 10v4h3.2l7.3 4V6L6.7 10z",
      "M17.4 9.4a3.8 3.8 0 0 1 0 5.2",
      "M19.8 7.2a7 7 0 0 1 0 9.6",
      "M6.5 14l.9 4.3h2.3L8.9 15.6",
    ],
    fill: ["M3.5 10v4h3.2l7.3 4V6L6.7 10z"],
  },
  waitlist: {
    main: [
      "M7 3.5h10M7 20.5h10",
      "M8 3.5c0 4.2 3.6 5 4 8.5-.4 3.5-4 4.3-4 8.5M16 3.5c0 4.2-3.6 5-4 8.5.4 3.5 4 4.3 4 8.5",
    ],
    fill: ["M9.2 19.2c.6-1.6 1.7-2.4 2.8-2.4s2.2.8 2.8 2.4z"],
  },
  reserves: {
    main: [
      "M8.4 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
      "M3 19c0-3.1 2.4-5.1 5.4-5.1s5.4 2 5.4 5.1",
      "M16.2 11.4v7.2",
      "M13.6 14l2.6-2.6 2.6 2.6",
    ],
    fill: ["M8.4 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"],
    soft: ["M20.2 18.6v-7.2", "M17.6 16l2.6 2.6 2.6-2.6"],
  },
  squad: {
    main: [
      "M9 4.9a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2z",
      "M3.4 19.2c0-3.3 2.5-5.4 5.6-5.4s5.6 2.1 5.6 5.4",
      "M16.6 7.6a2.5 2.5 0 1 1 0 5",
      "M17.2 14c2.1.4 3.6 2 3.6 4.4",
    ],
    fill: ["M9 4.9a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2z"],
  },
  shirt: {
    main: [
      "M8.6 4 4 6.6l1.9 4 2.1-.9V20h8V9.7l2.1.9 1.9-4L15.4 4c-.4 1.4-1.8 2.4-3.4 2.4S9 5.4 8.6 4z",
    ],
    fill: ["M8 9.7V20h8V9.7l-2 .8h-4z"],
    dots: [[14.2, 12.6, 0.8]],
  },
  trophy: {
    main: [
      "M8 4h8v5.2a4 4 0 0 1-8 0z",
      "M8 5.5H5.4v1.3A2.9 2.9 0 0 0 8.3 9.7M16 5.5h2.6v1.3a2.9 2.9 0 0 1-2.9 2.9",
      "M12 13.2v3.3M9.5 16.5h5V20h-5z",
      "M8 20.5h8",
    ],
    fill: ["M8 4h8v5.2a4 4 0 0 1-8 0z"],
  },
  stopwatch: {
    main: [
      "M12 6.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z",
      "M9.5 3h5M12 3v3.5",
      "M18.6 7l1.2-1.2",
    ],
    fill: ["M12 13.5V8.2a5.3 5.3 0 0 1 5.3 5.3z"],
    soft: ["M12 13.5l-2.4 2"],
  },
  formation: {
    main: ["M12 3.5a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z"],
    soft: [
      "M11 7.6 6.6 9.6M13 7.6l4.4 2M6.8 12.6 8.4 15.6M17.2 12.6l-1.6 3M10.2 18h3.6",
    ],
    dots: [
      [5.6, 10.8, 1.8],
      [18.4, 10.8, 1.8],
      [8.2, 17.4, 1.8],
      [15.8, 17.4, 1.8],
    ],
  },
  card: {
    main: [
      "M7.5 3.8h9A1.7 1.7 0 0 1 18.2 5.5v13A1.7 1.7 0 0 1 16.5 20.2h-9a1.7 1.7 0 0 1-1.7-1.7v-13A1.7 1.7 0 0 1 7.5 3.8z",
    ],
    fill: [
      "M7.5 3.8h9A1.7 1.7 0 0 1 18.2 5.5v13A1.7 1.7 0 0 1 16.5 20.2h-9a1.7 1.7 0 0 1-1.7-1.7v-13A1.7 1.7 0 0 1 7.5 3.8z",
    ],
  },
  assist: {
    main: ["M5.2 17.8C7 10.4 11.4 7.6 17.6 8", "M14.6 4.8l3.4 3.1-3 3.6"],
    dots: [[4.6, 18.4, 1.9]],
    soft: ["M9 20.4h10.4"],
  },
  corner: {
    main: ["M6 21V3.6", "M6 4.3h11.2l-2.6 3.6 2.6 3.7H6"],
    fill: ["M6 4.3h11.2l-2.6 3.6 2.6 3.7H6z"],
  },
  swap: {
    main: [
      "M4 8.2h12.6",
      "M13.6 5l3.2 3.2-3.2 3.2",
      "M20 15.8H7.4",
      "M10.4 12.6 7.2 15.8l3.2 3.2",
    ],
    fill: ["M4 5.4h4v5.6H4zM16 13h4v5.6h-4z"],
  },
  rotate360: {
    main: ["M20 12a8 8 0 1 1-2.5-5.8", "M20 4.2v4.4h-4.4"],
    soft: ["M9.6 10.2h1.7M9.6 13.8h1.7M13 10.2v3.6h1.7v-3.6z"],
  },
  // ── Six core attributes ────────────────────────────────────────────
  pace: {
    main: ["M13.4 3 6 13.4h5.1l-.9 7.6 7.7-10.6h-5.2z"],
    fill: ["M13.4 3 6 13.4h5.1l.9-5.6z"],
    soft: ["M3.4 9h2.4M2.6 12.2h1.8"],
  },
  shot: {
    main: [
      "M12 3.5a8.5 8.5 0 1 0 8.5 8.5",
      "M12 7.5a4.5 4.5 0 1 0 4.5 4.5",
      "M20.6 3.4 12.4 11.6M16.6 3.4h4v4",
    ],
    dots: [[12, 12, 1.5]],
  },
  pass: {
    main: [
      "M5.5 14.9a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z",
      "M18.5 3.9a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z",
      "M8.3 16.6c4.6.6 9.2-2.4 10-6.4",
      "M16.3 11.2l2.1-1.3 1.4 2",
    ],
    fill: [
      "M5.5 14.9a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z",
      "M18.5 3.9a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z",
    ],
  },
  dribble: {
    main: ["M3.6 18.4c2.8-.8 3.6-5.2 6.4-5.2s3.2 5 6 5 3.4-4 4.6-8"],
    fill: ["M8.4 21.2 10 17.2l1.6 4zM14.8 21.2l1.6-4 1.6 4z"],
    dots: [[20.6, 8.8, 1.7]],
  },
  defend: {
    main: ["M12 3.2 5 6v5.6c0 4.3 3 7.5 7 9.2 4-1.7 7-4.9 7-9.2V6z"],
    fill: ["M12 3.2V20.8c4-1.7 7-4.9 7-9.2V6z"],
    soft: ["M9 11.6l2.2 2.2 3.8-4"],
  },
  physical: {
    main: ["M6.6 7.4v9.2M17.4 7.4v9.2M3.8 9.6v4.8M20.2 9.6v4.8M6.6 12h10.8"],
    fill: ["M5 7.4h3.2v9.2H5zM15.8 7.4H19v9.2h-3.2z"],
  },
  // ── Position shorthands ────────────────────────────────────────────
  gk: {
    main: [
      "M7.2 11.2V6.6a1.2 1.2 0 0 1 2.4 0V10",
      "M9.6 10V5a1.2 1.2 0 0 1 2.4 0v5",
      "M12 10V5.4a1.2 1.2 0 0 1 2.4 0V10.6",
      "M14.4 10.6V7.8a1.2 1.2 0 0 1 2.4 0v5.9c0 3.6-2.1 6.2-5.6 6.2-2.6 0-4-1.3-5-3.1l-1.5-2.7c-.5-.9.4-1.9 1.3-1.5l1.6.9",
    ],
    fill: ["M6.4 20.6h9.2v2H6.4z"],
  },
} as const satisfies Record<string, IconShape>;

export type JbIconName = keyof typeof JB_ICONS;

interface JbIconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: JbIconName;
  size?: number | string;
  strokeWidth?: number;
  /** Set to false for a pure outline icon (e.g. on very busy backgrounds). */
  accent?: boolean;
  /** Accessible label. Omit for decorative icons (aria-hidden). */
  title?: string;
}

export function JbIcon({
  name,
  size = 20,
  strokeWidth = 1.75,
  accent = true,
  title,
  className,
  ...rest
}: JbIconProps) {
  const shape: IconShape = JB_ICONS[name];
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {accent &&
        shape.fill?.map(d => (
          <path
            key={`f-${d}`}
            d={d}
            fill="currentColor"
            fillOpacity={0.2}
            stroke="none"
          />
        ))}
      {accent &&
        shape.soft?.map(d => <path key={`s-${d}`} d={d} strokeOpacity={0.4} />)}
      {shape.main.map(d => (
        <path key={`m-${d}`} d={d} />
      ))}
      {shape.dots?.map(([cx, cy, r]) => (
        <circle
          key={`d-${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r={r}
          fill="currentColor"
          stroke="none"
        />
      ))}
    </svg>
  );
}

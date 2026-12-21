import { cn } from "@/lib/utils";

export type LoaderSize = "sm" | "md" | "lg";

const SIZE_CLASS: Record<LoaderSize, string> = {
  sm: "size-4",
  md: "size-8",
  lg: "size-24",
};

// Centre circle of a pitch in a 50x50 viewBox. Strokes grow as the mark
// shrinks so ring and arc stay legible; the small size drops the markings.
const GEOMETRY = {
  sm: { radius: 19, ring: 5, ringOpacity: 0.3, arc: 7, ball: 6, spot: 0 },
  md: {
    radius: 20,
    ring: 2.4,
    ringOpacity: 0.8,
    arc: 4.8,
    ball: 4.4,
    spot: 3.6,
  },
  lg: { radius: 21, ring: 1.4, ringOpacity: 0.8, arc: 3, ball: 3.2, spot: 2.6 },
} as const;

const CENTRE = 25;

interface LoaderProps {
  size?: LoaderSize;
  className?: string;
}

/**
 * The only spinner in the app. Decorative and painted with `currentColor`:
 * announce the wait with `PageLoader`, `LoadingStatus` or the busy control.
 */
export function Loader({ size = "sm", className }: LoaderProps) {
  const { radius, ring, ringOpacity, arc, ball, spot } = GEOMETRY[size];
  const start = CENTRE - radius;
  const end = CENTRE + radius;

  return (
    <svg
      viewBox="0 0 50 50"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      focusable="false"
      data-slot="loader"
      className={cn("shrink-0", SIZE_CLASS[size], className)}
    >
      <circle
        cx={CENTRE}
        cy={CENTRE}
        r={radius}
        strokeWidth={ring}
        strokeOpacity={ringOpacity}
      />
      {spot > 0 && (
        <>
          <line
            x1={start}
            y1={CENTRE}
            x2={end}
            y2={CENTRE}
            strokeWidth={ring}
          />
          <circle
            cx={CENTRE}
            cy={CENTRE}
            r={spot}
            fill="currentColor"
            stroke="none"
          />
        </>
      )}
      <g className="origin-center animate-spin [transform-box:view-box] motion-reduce:animate-[jb-pulse_1.6s_ease-in-out_infinite]">
        <path
          d={`M${CENTRE} ${start}A${radius} ${radius} 0 0 1 ${end} ${CENTRE}`}
          strokeWidth={arc}
          strokeLinecap="round"
        />
        <circle
          cx={end}
          cy={CENTRE}
          r={ball}
          fill="currentColor"
          stroke="none"
        />
      </g>
    </svg>
  );
}

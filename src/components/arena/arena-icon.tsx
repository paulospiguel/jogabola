import type { SVGProps } from "react";

export interface ArenaIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
  strokeWidth?: number | string;
}

/**
 * Stroke-based icon for the Arena destination in mobile navigation.
 * Depicts a top-down stadium / arena bowl with pitch perimeter lines
 * and a center circle.
 */
export function ArenaIcon({
  size = 20,
  strokeWidth = 1.9,
  className,
  ...props
}: ArenaIconProps) {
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
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {/* Outer stadium oval */}
      <rect x="2.5" y="5" width="19" height="14" rx="7" />
      {/* Inner pitch rectangle */}
      <rect x="6.2" y="8.2" width="11.6" height="7.6" rx="1.4" />
      {/* Halfway line */}
      <line x1="12" y1="8.2" x2="12" y2="15.8" />
      {/* Center circle */}
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}

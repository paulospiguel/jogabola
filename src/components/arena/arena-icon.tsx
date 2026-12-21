import type { SVGProps } from "react";

export interface ArenaIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
  strokeWidth?: number | string;
}

/**
 * Stroke-based architectural stadium / arena icon matching the approved
 * mobile navigation set: floodlight masts, curved stadium tiers, façade
 * pillars, and central pitch entrance arch.
 */
export function ArenaIcon({
  size = 22,
  strokeWidth = 1.85,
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
      {/* Stadium floodlight masts */}
      <path d="M5.5 7.5V4.5" />
      <path d="M4.2 4.5h2.6" />
      <path d="M9.5 6.8V3.8" />
      <path d="M8.3 3.8h2.4" />
      <path d="M14.5 6.8V3.8" />
      <path d="M13.3 3.8h2.4" />
      <path d="M18.5 7.5V4.5" />
      <path d="M17.2 4.5h2.6" />
      {/* Stadium rim & bowl façade */}
      <path d="M3 10.5c0-1.9 4-3.3 9-3.3s9 1.4 9 3.3v7.2c0 1.4-4 2.5-9 2.5s-9-1.1-9-2.5v-7.2Z" />
      <path d="M3 10.5c0 1.5 4 2.7 9 2.7s9-1.2 9-2.7" />
      {/* Vertical structural ribs & central entrance arch */}
      <path d="M7.5 13v6.5" />
      <path d="M16.5 13v6.5" />
      <path d="M10.2 20.1v-3.3a1.8 1.8 0 0 1 3.6 0v3.3" />
    </svg>
  );
}

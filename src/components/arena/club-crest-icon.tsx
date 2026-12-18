import type { SVGProps } from "react";

export interface ClubCrestIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
  strokeWidth?: number | string;
}

/**
 * Unique stroke-based icon for Club navigation and overview cards.
 * Distinct from the team Shield and generic Flag icons: depicts a
 * structured club crest topped with a three-point crown, diagonal sash,
 * and centered star mark.
 */
export function ClubCrestIcon({
  size = 18,
  strokeWidth = 1.8,
  className,
  ...props
}: ClubCrestIconProps) {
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
      {/* Subtle 3-point institutional crown */}
      <path d="M8.5 5.2 10 3.3l2 1.7 2-1.7 1.5 1.9" />
      {/* Pointed pennant / club crest body */}
      <path d="M5 7.5h14v5.8c0 4.2-3 6.8-7 8.4-4-1.6-7-4.2-7-8.4V7.5Z" />
      {/* Horizontal club band */}
      <path d="M5.1 11.4h13.8" />
      {/* Centered club diamond emblem */}
      <path d="M12 13.7l1.9 2-1.9 2-1.9-2 1.9-2Z" />
    </svg>
  );
}

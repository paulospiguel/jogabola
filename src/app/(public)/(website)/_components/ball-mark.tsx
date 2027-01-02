import type { SVGProps } from "react";

/** The match ball used as a marker across the public pages. */
export function BallMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="-14 -14 28 28" fill="none" aria-hidden="true" {...props}>
      <circle r="12.5" fill="#fff" stroke="#08120e" strokeWidth="1.6" />
      <path d="M0-5 4.8-1.5 3 4H-3L-4.8-1.5Z" fill="#08120e" />
      <path
        d="M0-5v-7M4.8-1.5l7-2.4M3 4l4.2 6M-3 4l-4.2 6M-4.8-1.5l-7-2.4"
        stroke="#08120e"
        strokeWidth="1.6"
      />
    </svg>
  );
}

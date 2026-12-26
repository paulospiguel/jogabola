import type { ReactNode } from "react";
import { JbAvatar } from "./avatar";

interface PitchMarkerProps {
  name: string;
  image?: string | null;
  number?: string | number | null;
  size?: number;
  away?: boolean;
  /** The simulator provides an atlas portrait instead of a single image. */
  children?: ReactNode;
}

export function PitchMarker({
  name,
  image,
  number,
  size = 52,
  away = false,
  children,
}: PitchMarkerProps) {
  const hasNumber = number != null && number !== "";
  const portraitSize = Math.round(size * (hasNumber ? 0.79 : 1));
  const inset = Math.max(1, Math.round(size * 0.045));
  return (
    <span
      className="relative inline-flex shrink-0 justify-center align-middle drop-shadow-md"
      style={{ width: size, height: size }}
    >
      <span
        className="overflow-hidden rounded-full ring-1 ring-arena-night"
        style={{
          width: portraitSize,
          height: portraitSize,
          backgroundColor: away ? "#ff9757" : "#c6ff00",
          padding: inset,
        }}
      >
        {children ?? (
          <JbAvatar
            name={name}
            image={image}
            fallbackStyle="neutral"
            className="[&_img]:object-top"
            size={portraitSize - inset * 2}
          />
        )}
      </span>
      {hasNumber && (
        <span
          className="absolute bottom-0 flex h-[36%] min-w-[42%] items-center justify-center rounded-full bg-white px-0.5 font-display font-bold leading-none text-arena-night ring-1 ring-arena-night"
          style={{ fontSize: Math.max(10, Math.round(size * 0.3)) }}
        >
          {number}
        </span>
      )}
    </span>
  );
}

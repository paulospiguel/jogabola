"use client";
import "./fixture-photo.css";
import Image from "next/image";
import { useState } from "react";

export function FixturePhoto({
  cover,
  scene,
  eventType,
}: {
  cover?: string | null;
  scene?: "kick" | "tunel" | "bola" | "huddle";
  eventType?: string | null;
}) {
  const [failed, setFailed] = useState<string>();
  const custom = cover && cover !== failed ? cover : null;
  const defaultScene =
    scene ??
    (eventType === "training"
      ? "huddle"
      : eventType === "challenge"
        ? "tunel"
        : "kick");
  return (
    <div
      aria-hidden
      className="fixture-photo"
      data-scene={custom ? "custom" : defaultScene}
    >
      <Image
        fill
        priority
        alt=""
        sizes="(min-width: 1024px) 560px, 100vw"
        unoptimized={!!custom}
        src={custom || `/images/website/${defaultScene}.webp`}
        onError={() => {
          if (custom) setFailed(custom);
        }}
      />
      {!custom && defaultScene === "kick" && (
        <svg
          aria-hidden="true"
          viewBox="0 0 64 54"
          fill="none"
          stroke="#d6ff41"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          <path strokeDasharray="3 4" d="M5 5Q15 35 56 41" />
          <path d="M2 2l6 6m0-6L2 8m47 26 8 7-9 5" />
        </svg>
      )}
    </div>
  );
}

"use client";
import "./fixture-photo.css";
import Image from "next/image";
import { useId, useState } from "react";

const SCENES = {
  jogo: "/images/arena/jogo.webp",
  treino: "/images/arena/treino.webp",
  outro: "/images/arena/outro.webp",
  tunel: "/images/website/tunel.webp",
  bola: "/images/website/bola.webp",
};
type Scene = keyof typeof SCENES;

const EVENT_SCENES: Record<string, Scene> = {
  training: "treino",
  challenge: "tunel",
  other: "outro",
};

/** Lines drawn over the players, in the 300 by 200 frame of each photo. */
const LINES: Partial<Record<Scene, { route: string; tip?: string }>> = {
  // From the foot on the ball to the free space ahead.
  jogo: {
    route: "M190 141 C183 133 177 122 175 107",
    tip: "M170.5 111.5 174.8 105.5 180 110.8",
  },
  // In and out of the cones, up to the ball.
  treino: {
    route:
      "M263 165 C259 153 248 150 241 157 S 228 168 221 157 S 208 143 201 148",
  },
};

function DrawnLine({ route, tip }: { route: string; tip?: string }) {
  const id = useId().replaceAll(":", "");
  return (
    <svg
      viewBox="0 0 300 200"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <mask id={id} maskUnits="userSpaceOnUse" width="300" height="200">
        <path
          d={route}
          stroke="white"
          strokeWidth="8"
          pathLength="1"
          strokeDasharray="1"
        />
      </mask>
      <path d={route} strokeDasharray="4 4" mask={`url(#${id})`} />
      {tip && <path className="fixture-tip" d={tip} />}
    </svg>
  );
}

export function FixturePhoto({
  cover,
  scene,
  eventType,
}: {
  cover?: string | null;
  scene?: Scene;
  eventType?: string | null;
}) {
  const [failed, setFailed] = useState<string>();
  const custom = cover && cover !== failed ? cover : null;
  const shown = scene ?? EVENT_SCENES[eventType ?? ""] ?? "jogo";
  const line = LINES[shown];
  return (
    <div
      aria-hidden
      className="fixture-photo"
      data-scene={custom ? "custom" : shown}
    >
      <div className="fixture-shot">
        <Image
          fill
          priority
          alt=""
          sizes="(min-width: 1024px) 560px, 100vw"
          unoptimized={!!custom}
          src={custom || SCENES[shown]}
          onError={() => {
            if (custom) setFailed(custom);
          }}
        />
        {!custom && line && <DrawnLine key={shown} {...line} />}
      </div>
    </div>
  );
}

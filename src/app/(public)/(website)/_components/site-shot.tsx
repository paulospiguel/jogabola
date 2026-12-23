import Image from "next/image";
import type { ReactNode } from "react";
import { TacticalPass } from "./three/tactical-pass";

const shots = {
  plans: {
    photo: "bola",
    height: 253,
    route: "M50 196 C96 219 174 212 212 171",
  },
  road: {
    photo: "tunel",
    height: 295,
    route: "M37 229 C89 264 175 257 234 199",
  },
  list: {
    photo: "field",
    height: 219,
    route: "M257 58 C278 68 291 80 301 105",
  },
  privacy: {
    photo: "field-mobile",
    height: 390,
    route: "M273 186 C299 198 317 212 341 243",
  },
  terms: {
    photo: "stadium",
    height: 162,
    route: "M124 114 C162 81 225 109 254 87",
  },
  disclaimer: {
    photo: "kick",
    height: 260,
    route: "M331 170 C318 208 286 231 259 220",
  },
  ai: { photo: "capitao" },
  contact: { photo: "jb-chegada" },
} as const;

export function SiteShot({
  kind,
  children,
}: {
  kind: keyof typeof shots;
  children?: ReactNode;
}) {
  const shot = shots[kind];
  return (
    <div className={`site-shot shot-${kind}`}>
      <div className="shot-plane">
        <Image
          fill
          src={`/images/website/${shot.photo}.webp`}
          alt=""
          loading="eager"
          fetchPriority="high"
          sizes="(max-width: 760px) 118vw, 100vw"
        />
        {"route" in shot && (
          <TacticalPass route={shot.route} height={shot.height} />
        )}
      </div>
      {children && <div className="shot-copy">{children}</div>}
    </div>
  );
}

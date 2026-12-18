"use client";

import {
  ArrowUpRight,
  CircleDot,
  Crosshair,
  Footprints,
  Shield,
  Shirt,
  Trophy,
} from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { type CSSProperties, useState } from "react";
import { Avatar3D } from "@/components/avatar3d/avatar-3d";
import type { AvatarConfig } from "@/components/avatar3d/avatar-config";
import type { OutfieldSkill } from "@/lib/self-assessment";
import css from "./club-card.module.css";
import { resolveCountryCode } from "./nationality-flag";
import { initials } from "./tokens";

export interface ClubCardData {
  name: string;
  team?: string | null;
  teamLogo?: string | null;
  color?: string | null;
  image?: string | null;
  avatarConfig?: AvatarConfig | null;
  cutout?: boolean | null;
  nationality?: string | null;
  position?: string | null;
  number?: string | number | null;
  overall?: number | null;
  evolution?: number | null;
  streak?: number | null;
  season?: string | null;
  games?: number | null;
  goals?: number | null;
  assists?: number | null;
  skills?: Partial<Record<OutfieldSkill | "goalkeeping", number>> | null;
}
type Side = "front" | "back";
const axes = [
  "pace",
  "finishing",
  "passing",
  "technique",
  "defense",
  "physical",
] as const;
function point(index: number, score: number) {
  const angle = (Math.PI * index) / 3;
  const radius = Math.max(0, Math.min(100, score)) * 1.12;
  return [240 + radius * Math.sin(angle), 185 - radius * Math.cos(angle)].map(
    x => Math.round(x * 100) / 100,
  );
}
function Radar({ skills }: { skills: ClubCardData["skills"] }) {
  const t = useTranslations("clubCard");
  const attributes = useTranslations("arenaSelfAssessment.skills");
  if (!skills || !axes.some(k => skills[k] != null))
    return <div className={css.empty}>{t("empty")}</div>;
  const label = (key: OutfieldSkill) =>
    key === "finishing" ? t("finishing") : attributes(`${key}.label`);
  const coords = axes.map((key, i) => point(i, skills[key] ?? 0));
  const complete = axes.every(k => skills[k] != null);
  return (
    <svg
      className={css.radar}
      viewBox="0 0 480 370"
      role="img"
      aria-label={axes.map(k => `${label(k)} ${skills[k] ?? "—"}`).join(", ")}
    >
      {complete && (
        <polygon points={coords.join(" ")} fill="#009959" stroke="none" />
      )}
      {[25, 50, 75, 100].map(level => (
        <polygon
          key={level}
          points={axes.map((_, i) => point(i, level)).join(" ")}
          stroke="white"
          fill="none"
          strokeWidth={level === 100 ? 3 : 1.2}
        />
      ))}
      {axes.map((k, i) => {
        const [x, y] = point(i, 100);
        return <line key={k} x1={240} y1={185} x2={x} y2={y} stroke="white" />;
      })}
      {complete && (
        <polygon
          points={coords.join(" ")}
          fill="none"
          stroke="#62ff90"
          strokeWidth="2"
        />
      )}
      {axes.map((k, i) => {
        const [x, y] = coords[i];
        const lx = i === 0 || i === 3 ? 240 : i < 3 ? 405 : 75;
        const ly = [32, 106, 237, 325, 237, 106][i];
        return (
          <g key={k} textAnchor="middle">
            {skills[k] != null && <circle cx={x} cy={y} r={8} fill="#ceff00" />}
            <text
              x={lx}
              y={ly}
              fontSize={label(k).length > 10 ? 20 : 25}
              fill="white"
            >
              {label(k)}
            </text>
            <text
              x={lx}
              y={ly + 35}
              fontSize={40}
              fontStyle="italic"
              fill="#ceff00"
            >
              {skills[k] ?? "—"}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Crest({ player }: { player: ClubCardData }) {
  const [failed, setFailed] = useState<string>();
  if (!player.team && !player.teamLogo) return null;
  return (
    <span className={css.crest} title={player.team ?? undefined}>
      {player.teamLogo && player.teamLogo !== failed ? (
        <Image
          alt=""
          width={64}
          height={64}
          unoptimized
          src={player.teamLogo}
          onError={() => setFailed(player.teamLogo ?? undefined)}
        />
      ) : (
        <Shield aria-hidden />
      )}
      <span>{player.team}</span>
    </span>
  );
}
const delta = (n: number) => (n > 0 ? `+${n}` : n);
function Front({ player: p }: { player: ClubCardData }) {
  const [failed, setFailed] = useState<string>();
  const t = useTranslations("clubCard");
  const [unsupported, setUnsupported] = useState(false);
  const hasImage = p.image && p.image !== failed;
  return (
    <>
      <div
        className={css.name}
        title={p.name}
        style={{
          fontSize: `${Math.max(5, Math.min(19, 194 / p.name.length))}cqw`,
        }}
      >
        {p.name}
      </div>
      <div className={css.portrait}>
        <div className={css.identity}>
          <Crest player={p} />
          {p.position && (
            <span>
              <Shirt aria-hidden />
              {p.position}
            </span>
          )}
          {p.nationality && (
            <span>
              {p.nationality.toUpperCase() === "PT" ? (
                <svg
                  role="img"
                  aria-label={p.nationality}
                  viewBox="0 0 60 40"
                  style={{
                    width: "15cqw",
                    height: "10cqw",
                    borderRadius: "1cqw",
                  }}
                >
                  <path fill="#f40017" d="M0 0h60v40H0z" />
                  <path fill="#00663a" d="M0 0h24v40H0z" />
                  <circle
                    cx="24"
                    cy="20"
                    r="10"
                    stroke="#fd0"
                    strokeWidth="2"
                    fill="none"
                  />
                  <path
                    d="M14 20h20M16 14l16 12M16 26l16-12M24 10v20"
                    stroke="#fd0"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M17 12h14v9a7 7 0 0 1-14 0z"
                    fill="#da1426"
                    stroke="white"
                    strokeWidth=".7"
                  />
                  <path d="M20 15h8v6a4 4 0 0 1-8 0z" fill="white" />
                  <path
                    d="M24 16v2m0 1v2m0 1v2m-2-5v2m4-2v2"
                    stroke="#04114a"
                    strokeWidth="1.4"
                  />
                </svg>
              ) : (
                <span>
                  {resolveCountryCode(p.nationality)?.toUpperCase() ?? "—"}
                </span>
              )}
            </span>
          )}
        </div>
        <div className={p.cutout && hasImage ? css.number : css.jerseyNumber}>
          {p.number}
        </div>
        {hasImage && p.image ? (
          <Image
            alt=""
            src={p.image}
            width={480}
            height={620}
            unoptimized
            onError={() => setFailed(p.image ?? undefined)}
            className={p.cutout ? css.cutout : css.photo}
          />
        ) : p.avatarConfig && !unsupported ? (
          <div className={css.photo} style={{ overflow: "hidden" }}>
            <Avatar3D
              config={p.avatarConfig}
              view="face"
              interactive={false}
              autoRotate={false}
              className="size-full"
              onUnsupported={() => setUnsupported(true)}
            />
          </div>
        ) : (
          <div className={css.initials}>{initials(p.name)}</div>
        )}
      </div>
      <div className={css.stub}>
        <div>
          <strong>{p.overall ?? "—"}</strong>
          {t("overall")}
        </div>
        {p.evolution != null && (
          <div>
            <strong>{delta(p.evolution)}</strong>
            {t("evolution")}
          </div>
        )}
        {p.streak != null && p.streak > 0 && (
          <div>
            <Trophy aria-hidden />
            {t("streak", { count: p.streak })}
          </div>
        )}
      </div>
      <div className={css.brand}>
        <CircleDot aria-hidden />
        JogaBola
      </div>
    </>
  );
}
function Back({ player: p }: { player: ClubCardData }) {
  const t = useTranslations("clubCard");
  const attributes = useTranslations("arenaSelfAssessment.skills");
  return (
    <>
      <div className={css.top}>
        <strong>
          {p.season ? t("season", { season: p.season }) : t("stats")}
        </strong>
        <Crest player={p} />
      </div>
      <div className={css.metrics}>
        {(["games", "goals", "assists"] as const).map((k, i) => {
          const Glyph = [Crosshair, CircleDot, Footprints][i];
          return (
            <div key={k}>
              <Glyph aria-hidden />
              <strong>{p[k] ?? "—"}</strong>
              {t(k)}
            </div>
          );
        })}
      </div>
      <div className={css.heading}>
        <strong>{t("assessment")}</strong>
        {p.evolution != null && (
          <strong>
            {p.evolution > 0 && (
              <ArrowUpRight aria-hidden className="inline-block size-[1em]" />
            )}
            {delta(p.evolution)}
          </strong>
        )}
      </div>
      <Radar skills={p.skills} />
      <div className={css.ribbon}>
        {p.skills?.goalkeeping != null && (
          <span>
            {attributes("goalkeeping.label")} {p.skills.goalkeeping}
          </span>
        )}
        {p.streak != null && p.streak > 0 ? (
          <span>
            <Trophy aria-hidden />
            {t("streak", { count: p.streak })}
          </span>
        ) : (
          <span>{p.name}</span>
        )}
      </div>
    </>
  );
}
export function ClubCard({
  player,
  side,
}: {
  player: ClubCardData;
  side: Side;
}) {
  const t = useTranslations("clubCard");
  const accent =
    player.color && /^#[a-f0-9]{6}$/i.test(player.color)
      ? player.color
      : "#008257";
  return (
    <article
      aria-label={`${t("player")} · ${player.name}`}
      className={css.frame}
      style={{ "--kit": accent } as CSSProperties}
    >
      <div className={side === "front" ? css.front : css.back}>
        {side === "front" ? (
          <Front player={player} />
        ) : (
          <Back player={player} />
        )}
      </div>
    </article>
  );
}

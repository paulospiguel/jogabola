"use client";

import {
  ArrowUpRight,
  CircleDot,
  Crosshair,
  Footprints,
  Mail,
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
import { NationalityFlag } from "./nationality-flag";
import { initials } from "./tokens";

export interface ClubCardData {
  name: string;
  team?: string | null;
  teamLogo?: string | null;
  color?: string | null;
  accentColor?: string | null;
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
  roleLabel?: string | null;
  roleTone?: "owner" | "staff" | "pending" | null;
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
function RoleBadgeSvg({ tone }: { tone: "owner" | "staff" | "pending" }) {
  switch (tone) {
    case "owner":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Bespoke crown for team owner */}
          <path d="M3.5 17.5h17l-1.5-9-4.5 3.5L12 6l-2.5 6L5 8.5l-1.5 9Z" />
          <path d="M4 20h16" />
        </svg>
      );
    case "staff":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Bespoke coach whistle for staff */}
          <path d="M4 11h10a4 4 0 1 1-3.2 6.4L9 15H4v-4Z" />
          <path d="M12 11V8.5" />
          <circle cx="14" cy="14" r="1.2" fill="currentColor" stroke="none" />
          <path d="M17.5 6.5 19 5" />
        </svg>
      );
    case "pending":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Bespoke clock for pending verification */}
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3 2" />
        </svg>
      );
  }
}

function Front({
  player: p,
  onEmail,
  emailLabel,
}: {
  player: ClubCardData;
  onEmail?: () => void;
  emailLabel?: string;
}) {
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
              <NationalityFlag nationality={p.nationality} size={22} />
            </span>
          )}
        </div>
        <div className={p.cutout && hasImage ? css.number : css.jerseyNumber}>
          {p.number}
        </div>
        {onEmail && (
          <div className={css.topActions}>
            <button
              type="button"
              className={css.mailBtn}
              onClick={event => {
                event.preventDefault();
                event.stopPropagation();
                onEmail();
              }}
              aria-label={emailLabel}
              title={emailLabel}
            >
              <Mail aria-hidden />
            </button>
          </div>
        )}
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
        {p.roleTone && (
          <span
            role="img"
            aria-label={p.roleLabel ?? p.roleTone}
            title={p.roleLabel ?? undefined}
            className={css.avatarRoleBadge}
            data-tone={p.roleTone}
          >
            <RoleBadgeSvg tone={p.roleTone} />
          </span>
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
  onEmail,
  emailLabel,
  className,
}: {
  player: ClubCardData;
  side: Side;
  onEmail?: () => void;
  emailLabel?: string;
  className?: string;
}) {
  const t = useTranslations("clubCard");
  const accent =
    player.color && /^#[a-f0-9]{6}$/i.test(player.color)
      ? player.color
      : "#008257";
  const variant =
    player.roleTone === "owner" || player.roleTone === "staff"
      ? player.roleTone
      : "default";
  const frameStyle = {
    "--kit": accent,
    ...(variant === "default" &&
    player.accentColor &&
    /^#[a-f0-9]{6}$/i.test(player.accentColor)
      ? { "--lime": player.accentColor }
      : {}),
  } as CSSProperties;
  return (
    <article
      aria-label={`${t("player")} · ${player.name}`}
      className={`${css.frame}${className ? ` ${className}` : ""}`}
      data-variant={variant}
      style={frameStyle}
    >
      <div className={side === "front" ? css.front : css.back}>
        {side === "front" ? (
          <Front player={player} onEmail={onEmail} emailLabel={emailLabel} />
        ) : (
          <Back player={player} />
        )}
      </div>
    </article>
  );
}

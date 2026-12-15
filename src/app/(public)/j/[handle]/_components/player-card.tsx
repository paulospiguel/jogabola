import { MapPin, Shirt, Sparkles, UserRound } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { RADAR_SKILLS } from "@/app/(mobile)/(protected)/arena/squads/player/[id]/_components/skill-meta";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import type { PublicPlayerProfile } from "@/db/queries/player-profile";
import { getRegionDisplayName } from "@/lib/profile-details";
import { cardAccent } from "../_utils/card-accent";

/** Athletic player identity card. Server-rendered: no client JS. */
export async function PlayerCard({ player }: { player: PublicPlayerProfile }) {
  const [t, tSelf, locale] = await Promise.all([
    getTranslations("playerProfile"),
    getTranslations("arenaSelfAssessment"),
    getLocale(),
  ]);
  const { rating } = player;
  const accent = cardAccent(rating?.overall);

  const facts = [
    player.age ? t("age", { age: player.age }) : null,
    player.preferredFoot ? t(`foot.${player.preferredFoot}`) : null,
  ].filter(Boolean);

  return (
    <article
      className="relative isolate overflow-hidden rounded-[26px] border border-arena-border bg-arena-surface shadow-[0_14px_40px_-24px_rgba(16,46,34,0.22)]"
      style={{
        borderColor: rating ? `${accent}55` : undefined,
      }}
    >
      {/* Sporty header banner */}
      <div
        className="relative h-28 w-full overflow-hidden border-b border-arena-border/60"
        style={{
          background: `radial-gradient(110% 100% at 85% 0%, ${accent}38 0%, transparent 65%), linear-gradient(135deg, ${accent}18 0%, transparent 70%), repeating-linear-gradient(120deg, transparent 0 22px, ${accent}0d 22px 24px)`,
        }}
      >
        {/* Top-left rating / shirt pill */}
        <div className="absolute left-4 top-4 flex items-center gap-2">
          {rating ? (
            <div className="flex items-center gap-2 rounded-2xl border border-arena-border/80 bg-arena-surface/95 px-3 py-1.5 shadow-xs backdrop-blur-sm">
              <span
                className="jb-stat-value text-[26px] leading-none"
                style={{ color: accent }}
              >
                {rating.overall.toFixed(1)}
              </span>
              <div className="flex flex-col leading-tight">
                <span className="jb-font-esports text-[11px] font-extrabold uppercase text-arena-text">
                  {tSelf(`positions.${rating.primaryPosition}.label`).slice(
                    0,
                    3,
                  )}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-arena-text-muted">
                  {t("card.overall")}
                </span>
              </div>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-arena-border/80 bg-arena-surface/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-arena-text-sec backdrop-blur-sm">
              <Sparkles
                className="size-3 text-arena-primary"
                aria-hidden="true"
              />
              {t("card.noRating")}
            </span>
          )}

          {player.shirtNumber ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-arena-border/80 bg-arena-surface/90 px-2.5 py-1 text-xs font-extrabold tabular-nums text-arena-text backdrop-blur-sm">
              <Shirt
                className="size-3 text-arena-text-muted"
                aria-hidden="true"
              />
              #{player.shirtNumber}
            </span>
          ) : null}
        </div>

        {/* Top-right open to teams pill */}
        {player.openToTeams ? (
          <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-arena-primary/35 bg-arena-primary/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-arena-primary backdrop-blur-sm">
            <span className="size-1.5 rounded-full bg-arena-primary" />
            {t("card.openToTeams")}
          </span>
        ) : null}
      </div>

      {/* Crisp overlapping circular avatar */}
      <div className="relative -mt-14 flex flex-col items-center px-5 pb-6 text-center">
        <div
          className="relative flex size-28 items-center justify-center overflow-hidden rounded-full border-4 border-arena-surface bg-arena-surface-el shadow-md"
          style={{
            boxShadow: rating
              ? `0 0 0 2px ${accent}55, 0 10px 24px -10px rgba(16,46,34,0.28)`
              : "0 0 0 1.5px var(--color-arena-border), 0 10px 24px -10px rgba(16,46,34,0.18)",
          }}
        >
          {player.image ? (
            // biome-ignore lint/performance/noImgElement: avatars may be data URLs or arbitrary hosts
            <img
              src={player.image}
              alt={player.name}
              className="size-full object-cover"
              fetchPriority="high"
            />
          ) : (
            <UserRound
              aria-hidden="true"
              className="size-12 text-arena-text-muted"
              strokeWidth={1.5}
            />
          )}
        </div>

        <h1 className="jb-title mt-3.5 text-[24px] leading-tight text-balance uppercase sm:text-[26px]">
          {player.name}
        </h1>
        <p className="mt-0.5 font-mono text-xs font-semibold text-arena-text-muted">
          @{player.handle}
        </p>

        {/* Metadata chips */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-arena-text-sec">
          {player.city ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-arena-border bg-arena-bg/70 px-2.5 py-1 font-semibold">
              <MapPin
                aria-hidden="true"
                className="size-3.5 text-arena-primary"
              />
              {player.city}
            </span>
          ) : null}

          <span className="inline-flex items-center gap-1.5 rounded-full border border-arena-border bg-arena-bg/70 px-2.5 py-1 font-semibold">
            <NationalityFlag
              nationality={player.nationality}
              undefinedLabel={t("card.nationalityUndefined")}
              size={14}
            />
            <span>
              {player.nationality
                ? getRegionDisplayName(player.nationality, locale)
                : t("card.nationalityUndefined")}
            </span>
          </span>

          {facts.map(fact => (
            <span
              key={fact}
              className="inline-flex items-center rounded-full border border-arena-border bg-arena-bg/70 px-2.5 py-1 font-semibold"
            >
              {fact}
            </span>
          ))}
        </div>

        {rating ? (
          <dl className="mt-5 grid w-full grid-cols-3 gap-2 border-t border-arena-border/70 pt-4">
            {RADAR_SKILLS.map(skill => (
              <div
                key={skill}
                className="flex flex-col-reverse items-center rounded-xl border border-arena-border/60 bg-arena-bg/50 px-2 py-2"
              >
                <dt className="text-[10px] font-extrabold uppercase tracking-wider text-arena-text-muted">
                  <abbr
                    title={tSelf(`skills.${skill}.label`)}
                    className="no-underline"
                  >
                    {t(`abbr.${skill}`)}
                  </abbr>
                </dt>
                <dd className="jb-stat-value text-[20px] leading-tight text-arena-text">
                  {rating[skill]}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </article>
  );
}

import { MapPin, UserRound } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { RADAR_SKILLS } from "@/app/(mobile)/(protected)/arena/squads/player/[id]/_components/skill-meta";
import type { PublicPlayerProfile } from "@/db/queries/player-profile";
import { getRegionDisplayName } from "@/lib/profile-details";
import { cardAccent } from "../_utils/card-accent";

/** Trading-card style hero. Server-rendered: no client JS. */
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
    player.nationality
      ? getRegionDisplayName(player.nationality, locale)
      : null,
  ].filter(Boolean);

  return (
    <article
      className="relative isolate overflow-hidden rounded-[28px] border-2 bg-arena-surface"
      style={{
        borderColor: `${accent}66`,
        boxShadow: `0 24px 70px -28px ${accent}80`,
      }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background: `radial-gradient(120% 70% at 80% 0%, ${accent}38 0%, transparent 60%), repeating-linear-gradient(115deg, transparent 0 26px, ${accent}0d 26px 28px)`,
        }}
      />

      <div className="relative aspect-[4/5] w-full">
        {player.image ? (
          // biome-ignore lint/performance/noImgElement: avatars may be data URLs or arbitrary hosts
          <img
            src={player.image}
            alt={player.name}
            className="absolute inset-0 size-full object-cover"
            fetchPriority="high"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <UserRound
              aria-hidden="true"
              className="size-40 opacity-30"
              style={{ color: accent }}
              strokeWidth={1}
            />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-arena-surface via-arena-surface/20 to-transparent" />

        <div className="absolute top-4 left-4 flex flex-col items-center rounded-2xl border border-arena-border bg-arena-surface/90 px-3 py-2.5 backdrop-blur-sm">
          {rating ? (
            <>
              <span
                className="jb-stat-value text-[40px]"
                style={{ color: accent }}
              >
                {rating.overall.toFixed(1)}
              </span>
              <span className="jb-kicker mt-0.5">{t("card.overall")}</span>
              <span className="jb-font-esports mt-1.5 border-arena-border border-t pt-1.5 text-[13px] font-extrabold text-arena-text uppercase">
                {tSelf(`positions.${rating.primaryPosition}.label`).slice(0, 3)}
              </span>
            </>
          ) : (
            <span className="jb-kicker max-w-20 text-center">
              {t("card.noRating")}
            </span>
          )}
          {player.shirtNumber ? (
            <span className="jb-stat-value mt-1.5 text-[18px] text-arena-text-sec">
              #{player.shirtNumber}
            </span>
          ) : null}
        </div>
      </div>

      <div className="relative -mt-16 flex flex-col gap-3 px-5 pb-5 text-center">
        <h1 className="jb-title text-[32px] text-balance uppercase">
          {player.name}
        </h1>

        {player.city ? (
          <p className="flex items-center justify-center gap-1.5 text-[13px] text-arena-text-sec">
            <MapPin aria-hidden="true" className="size-3.5" />
            {player.city}
          </p>
        ) : null}

        {facts.length > 0 ? (
          <p className="text-[12px] text-arena-text-sec">{facts.join(" · ")}</p>
        ) : null}

        {player.openToTeams ? (
          <span
            className="mx-auto rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
            style={{
              color: accent,
              borderColor: `${accent}55`,
              backgroundColor: `${accent}1f`,
            }}
          >
            {t("card.openToTeams")}
          </span>
        ) : null}

        {rating ? (
          <dl
            className="mt-1 grid grid-cols-3 gap-y-3 border-t pt-4"
            style={{ borderColor: `${accent}33` }}
          >
            {RADAR_SKILLS.map(skill => (
              <div key={skill} className="flex flex-col-reverse items-center">
                <dt className="jb-kicker">
                  <abbr
                    title={tSelf(`skills.${skill}.label`)}
                    className="no-underline"
                  >
                    {t(`abbr.${skill}`)}
                  </abbr>
                </dt>
                <dd className="jb-stat-value text-[22px] text-arena-text">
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

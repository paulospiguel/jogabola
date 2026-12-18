import { MapPin } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { credentialScores } from "@/app/(mobile)/(protected)/arena/squads/player/[id]/_components/skill-meta";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import { PlayerCredential } from "@/components/arena/player-credential";
import type { PublicPlayerProfile } from "@/db/queries/player-profile";
import { getRegionDisplayName } from "@/lib/profile-details";

export async function PlayerCard({ player }: { player: PublicPlayerProfile }) {
  const [t, tSelf, locale] = await Promise.all([
    getTranslations("playerProfile"),
    getTranslations("arenaSelfAssessment"),
    getLocale(),
  ]);
  const { rating } = player;

  const facts = [
    player.age ? t("age", { age: player.age }) : null,
    player.preferredFoot ? t(`foot.${player.preferredFoot}`) : null,
  ].filter(Boolean);

  return (
    <article className="space-y-3">
      <h1 className="sr-only">{player.name}</h1>
      <PlayerCredential
        publicUrl={player.isPublished ? `/players/${player.handle}` : undefined}
        player={{
          name: player.name,
          image: player.image,
          nationality: player.nationality,
          number: player.shirtNumber,
          position: rating
            ? tSelf(`positions.${rating.primaryPosition}.label`)
            : null,
          ...credentialScores(rating?.overall ?? null, rating),
          // Only a single visible verified team is unambiguous. Never use hidden history.
          team:
            player.verified.length === 1 ? player.verified[0].teamName : null,
          games: player.verified.length
            ? player.verified.reduce((sum, entry) => sum + entry.matches, 0)
            : null,
        }}
      />
      <div className="flex flex-col items-center text-center">
        {player.openToTeams && (
          <span className="rounded-full bg-arena-primary/10 px-3 py-1 text-xs font-bold text-arena-primary">
            {t("card.openToTeams")}
          </span>
        )}
        {!rating && (
          <p className="text-xs text-arena-text-muted">{t("card.noRating")}</p>
        )}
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
      </div>
    </article>
  );
}

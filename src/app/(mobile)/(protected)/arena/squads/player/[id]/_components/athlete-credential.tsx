"use client";

import { useLocale, useTranslations } from "next-intl";
import { PlayerCredential } from "@/components/arena/player-credential";
import { calculateAgeFromBirthDate } from "@/lib/profile-details";
import type { AthleteProfileViewProps } from "./athlete-profile-view";
import { credentialScores } from "./skill-meta";
export function AthleteCredential({
  athlete,
  team,
  positionLabel,
}: Pick<AthleteProfileViewProps, "athlete" | "team"> & {
  positionLabel: string;
}) {
  const locale = useLocale();
  const tr = useTranslations("arenaAthleteProfile");
  const memberSince = athlete.createdAt
    ? new Date(athlete.createdAt).toLocaleDateString(locale, {
        month: "short",
        year: "numeric",
      })
    : null;
  const age = calculateAgeFromBirthDate(athlete.birthDate);

  return (
    <div className="space-y-4 py-4">
      <div className="mx-auto w-full max-w-[24rem] min-w-0">
        <PlayerCredential
          key={athlete.id}
          player={{
            name: athlete.name,
            team: team?.name,
            teamLogo: team?.logoUrl,
            image: athlete.image,
            number: athlete.shirtNumber,
            nationality: athlete.nationality,
            position: positionLabel,
            ...credentialScores(athlete.selfRating, athlete.skills),
          }}
        />
      </div>
      {athlete.bio && <p>{athlete.bio}</p>}
      <p>
        {[
          memberSince && tr("identity.memberSince", { date: memberSince }),
          age != null && tr("info.ageValue", { age }),
          athlete.preferredFoot &&
            `${tr("info.foot")} · ${tr(`info.feet.${athlete.preferredFoot}`)}`,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </div>
  );
}

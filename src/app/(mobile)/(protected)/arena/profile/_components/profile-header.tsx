"use client";
import { Pencil, Settings } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { JbAvatar } from "@/components/arena/avatar";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import { getRegionDisplayName } from "@/lib/profile-details";
import type { SelfAssessment } from "@/lib/self-assessment";
import type { ProfileUser } from "./profile-container";

export function Portrait({
  image,
  name,
  id,
}: {
  image: string | null;
  name: string;
  id: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!image || failed === image)
    return (
      <div className="pf-monogram">
        <JbAvatar id={id} name={name} size={88} />
      </div>
    );
  return (
    <Image
      alt=""
      width={340}
      height={390}
      src={image}
      className="pf-portrait"
      unoptimized
      priority
      onError={() => setFailed(image)}
    />
  );
}

interface Props {
  user: ProfileUser;
  rating: SelfAssessment | null;
  edit: () => void;
  preferences: () => void;
}
export function ProfileHeader({ user, rating, edit, preferences }: Props) {
  const t = useTranslations();
  const locale = useLocale();
  const name = user.name || t("profilePage.fallbacks.player");
  const number =
    user.shirtNumber != null
      ? t("profileV5.shirt", { number: user.shirtNumber })
      : null;
  const position = rating
    ? t(`arenaSelfAssessment.positions.${rating.primaryPosition}.label`)
    : null;
  const foot = user.preferredFoot ? t(`profileV5.${user.preferredFoot}`) : null;
  const country = user.nationality
    ? getRegionDisplayName(user.nationality, locale)
    : null;
  return (
    <header className="pf-header">
      <div className="pf-head">
        <h1>{t("arenaNav.profile")}</h1>
        <button type="button" className="press pf-soft" onClick={edit}>
          <Pencil size={17} />
          {t("profilePage.profileCard.edit")}
        </button>
        <button
          type="button"
          className="press pf-soft"
          aria-label={t("profilePage.preferences.open")}
          onClick={preferences}
        >
          <Settings size={19} />
        </button>
      </div>
      <div className="pf-bio">
        <div className="pf-identity">
          {(number || position) && (
            <p className="pf-eyebrow">
              {[number, position].filter(Boolean).join(" / ")}
            </p>
          )}
          <h2
            data-long={
              name.length > 17 || name.split(" ").some(n => n.length > 9)
            }
          >
            {name}
          </h2>
          {(country || foot) && (
            <p className="pf-country">
              {country && (
                <NationalityFlag nationality={user.nationality} size={19} />
              )}
              {[country, foot].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <div className="pf-visual">
          <span aria-hidden="true">{user.shirtNumber}</span>
          <Portrait image={user.image} name={name} id={user.id} />
        </div>
        <svg
          viewBox="0 0 62 54"
          className="pf-play"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M3 3l8 8m0-8-8 8M14 9q28 10 39 36" strokeDasharray="5 4" />
          <path d="M43 40l11 6 1-12" />
        </svg>
      </div>
    </header>
  );
}

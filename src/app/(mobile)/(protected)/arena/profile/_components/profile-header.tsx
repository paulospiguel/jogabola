"use client";
import { Camera, Pencil, Settings } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { JbAvatar } from "@/components/arena/avatar";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import {
  SCREEN_HEADER_ACTION,
  SCREEN_HEADER_ICON_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";
import { getRegionDisplayName } from "@/lib/profile-details";
import type { SelfAssessment } from "@/lib/self-assessment";
import type { ProfileUser } from "./profile-container";

/** Profile photo, or initials, always inside the round avatar frame. */
export function Portrait({
  image,
  name,
  id,
}: {
  image: string | null;
  name: string;
  id: string;
}) {
  return (
    <div className="pf-monogram">
      <JbAvatar id={id} image={image} name={name} size={88} />
    </div>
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
    <div className="pf-header">
      <ScreenHeader
        className="pf-head"
        title={t("arenaNav.profile")}
        actions={
          <>
            <button
              type="button"
              className={SCREEN_HEADER_ACTION}
              onClick={edit}
            >
              <Pencil size={17} aria-hidden />
              {t("profilePage.profileCard.edit")}
            </button>
            <button
              type="button"
              className={SCREEN_HEADER_ICON_ACTION}
              aria-label={t("profilePage.preferences.open")}
              onClick={preferences}
            >
              <Settings size={19} aria-hidden />
            </button>
          </>
        }
      />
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
          <button
            type="button"
            className="press pf-photo"
            aria-label={t(
              user.image
                ? "profilePage.editProfileSheet.changePhoto"
                : "profileV5.photo",
            )}
            onClick={edit}
          >
            <Portrait image={user.image} name={name} id={user.id} />
            <Camera size={18} aria-hidden />
          </button>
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
    </div>
  );
}

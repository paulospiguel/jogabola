"use client";
import { AnimatePresence } from "framer-motion";
import {
  Camera,
  ChevronRight,
  Globe2,
  LockKeyhole,
  Route,
  ShieldAlert,
  ShieldCheck,
  Target,
} from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { SelfAssessment } from "@/lib/self-assessment";
import type { PreferredFoot } from "@/schemas/profile.schema";
import type { PendingTransfer } from "./danger-zone";
import { ProfileEditSheet } from "./profile-edit-sheet";
import { ProfileHeader } from "./profile-header";
import { ProfileNotificationsSheet } from "./profile-notifications-sheet";
import { ProfilePreferencesSheet } from "./profile-preferences-sheet";
import { ProfileRadar } from "./profile-radar";
import { ProfileSecuritySheet } from "./profile-security-sheet";
import { ProfileTeams } from "./profile-teams";

type ActiveSheet =
  | "preferences"
  | "notifications"
  | "security"
  | "edit-profile"
  | null;

interface ProfileContainerProps {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    emailVerified: boolean;
    phone?: string;
    bio?: string | null;
    nationality?: string | null;
    birthDate?: string | null;
    preferredFoot?: PreferredFoot | null;
    shirtNumber?: number | null;
  };
  realTeams: import("./profile-teams").TeamEntry[];
  published: boolean;
  passkeysCount: number;
  rating: SelfAssessment | null;
  pendingTransfer: PendingTransfer | null;
}

export type ProfileUser = ProfileContainerProps["user"];
export function ProfileContainer({
  user,
  realTeams,
  rating,
  published,
  passkeysCount,
  pendingTransfer,
}: ProfileContainerProps) {
  const t = useTranslations("profileV5");
  const journey = useTranslations("personalJourney");
  const assessment = useTranslations("arenaSelfAssessment");
  const format = useFormatter();
  const [expanded, setExpanded] = useState<number | null>(null);
  const [returnSheet, setReturnSheet] = useState<ActiveSheet>(null);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  useEffect(() => {
    const sheet = new URLSearchParams(location.search).get("sheet");
    if (
      sheet === "preferences" ||
      sheet === "notifications" ||
      sheet === "security" ||
      sheet === "edit-profile"
    )
      setActiveSheet(sheet);
  }, []);
  const handleCloseSheet = () => {
    setActiveSheet(returnSheet);
    setReturnSheet(null);
    const url = new URL(location.href);
    if (url.searchParams.has("sheet")) {
      url.searchParams.delete("sheet");
      history.replaceState(history.state, "", url);
    }
  };
  const backPreferences = () => {
    setReturnSheet(null);
    setActiveSheet("preferences");
  };
  const Visibility = published ? Globe2 : LockKeyhole;
  const Email = user.emailVerified ? ShieldCheck : ShieldAlert;
  const compact = expanded !== null;
  return (
    <div className="pf-home" data-open={compact}>
      <ProfileHeader
        user={user}
        rating={rating}
        edit={() => setActiveSheet("edit-profile")}
        preferences={() => setActiveSheet("preferences")}
      />
      <div className="pf-content">
        <div className="pf-actions">
          <div className="pf-verified">
            <span>
              <Email size={19} aria-hidden="true" />
              {t(user.emailVerified ? "verified" : "unverified")}
            </span>
            {!user.image && (
              <button
                type="button"
                className="press pf-soft"
                onClick={() => setActiveSheet("edit-profile")}
              >
                <Camera size={17} />
                {t("photo")}
              </button>
            )}
          </div>
          <Link href="/arena/journey" prefetch={false} className="pf-row press">
            <Route className="pf-icon" aria-hidden="true" />
            <span>
              <b>{journey("title")}</b>
              <small>{journey("hint")}</small>
            </span>
            <ChevronRight size={19} aria-hidden="true" />
          </Link>
          <Link
            href="/arena/profile/public"
            className="pf-row pf-visibility press"
          >
            <Visibility className="pf-icon" aria-hidden="true" />
            <span>
              <b>{t("athletePage")}</b>
              <small>{t(published ? "publicHint" : "privateHint")}</small>
            </span>
            <ChevronRight size={19} />
          </Link>
          <Link
            href="/arena/profile/self-assessment"
            className="pf-row pf-rating press"
          >
            {rating ? (
              <ProfileRadar rating={rating} />
            ) : (
              <Target
                size={35}
                className="text-arena-primary"
                aria-hidden="true"
              />
            )}
            <span>
              <b>{assessment("card.title")}</b>
              <small>{t(rating ? "review" : "start")}</small>
            </span>
            {rating && (
              <strong className="pf-score">
                {format.number(rating.overall, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
                <small> / 10</small>
              </strong>
            )}
            <ChevronRight size={19} />
          </Link>
        </div>
        <ProfileTeams
          teams={realTeams}
          expandedId={expanded}
          onExpand={setExpanded}
        />
      </div>
      <AnimatePresence>
        {activeSheet === "preferences" && (
          <ProfilePreferencesSheet
            pendingTransfer={pendingTransfer}
            onOpenSubSheet={sheet => {
              setReturnSheet("preferences");
              setActiveSheet(sheet);
            }}
            onClose={handleCloseSheet}
          />
        )}
        {activeSheet === "notifications" && (
          <ProfileNotificationsSheet
            onBack={backPreferences}
            onClose={handleCloseSheet}
          />
        )}
        {activeSheet === "edit-profile" && (
          <ProfileEditSheet
            published={published}
            user={user}
            onClose={handleCloseSheet}
          />
        )}
        {activeSheet === "security" && (
          <ProfileSecuritySheet
            onBack={backPreferences}
            passkeysCount={passkeysCount}
            onClose={handleCloseSheet}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import {
  getCareerEntries,
  getVerifiedHistory,
} from "@/db/queries/player-profile";
import {
  playerPublicProfiles,
  profile as profileTable,
  user as userTable,
} from "@/db/schema";
import { getCachedSession } from "@/lib/get-session";
import { getPublishBlocker, suggestHandle } from "@/lib/player-profile";
import { extractAthleteProfileDetails } from "@/lib/profile-details";
import { CareerEditor } from "./_components/career-editor";
import { PublicProfileForm } from "./_components/public-profile-form";

export default async function PublicProfileSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ panel?: string | string[] }>;
}) {
  const session = await getCachedSession();
  if (!session?.user) redirect("/auth");

  const historyPanel = (await searchParams).panel === "history";
  const userId = session.user.id;
  const [settings, career, userRow, profileRow, history] = await Promise.all([
    db
      .select()
      .from(playerPublicProfiles)
      .where(eq(playerPublicProfiles.userId, userId))
      .limit(1)
      .then(rows => rows[0] ?? null),
    getCareerEntries(userId),
    db
      .select({
        name: userTable.name,
        image: userTable.image,
      })
      .from(userTable)
      .where(eq(userTable.id, userId))
      .limit(1)
      .then(rows => rows[0] ?? null),
    db
      .select({ customFields: profileTable.customFields })
      .from(profileTable)
      .where(eq(profileTable.userId, userId))
      .limit(1)
      .then(rows => rows[0] ?? null),
    getVerifiedHistory(userId),
  ]);

  const details = extractAthleteProfileDetails(profileRow?.customFields);
  const blocker = getPublishBlocker(details.birthDate);
  const playerName = userRow?.name ?? session.user.name ?? "";

  return (
    <PublicProfileForm
      key={historyPanel ? "history" : "home"}
      initialHistory={historyPanel}
      blocker={blocker}
      history={history}
      user={{
        id: userId,
        name: playerName,
        image: userRow?.image ?? session.user.image ?? null,
      }}
      savedHandle={settings?.handle ?? null}
      initial={{
        handle: settings?.handle ?? suggestHandle(playerName, userId),
        isPublic: Boolean(settings?.isPublic && !blocker),
        city: settings?.city ?? "",
        instagram: settings?.instagramHandle ?? "",
        tiktok: details.socialLinks?.tiktok ?? "",
        youtube: details.socialLinks?.youtube ?? "",
        x: details.socialLinks?.x ?? "",
        website: details.socialLinks?.website ?? "",
        openToTeams: settings?.openToTeams ?? false,
        showVerifiedHistory: settings?.showVerifiedHistory ?? true,
      }}
    >
      <CareerEditor entries={career} />
    </PublicProfileForm>
  );
}

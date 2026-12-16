import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { getCareerEntries } from "@/db/queries/player-profile";
import {
  playerPublicProfiles,
  profile as profileTable,
  user as userTable,
} from "@/db/schema";
import { getCachedSession } from "@/lib/get-session";
import { suggestHandle } from "@/lib/player-profile";
import { extractAthleteProfileDetails } from "@/lib/profile-details";
import { CareerEditor } from "./_components/career-editor";
import { PublicProfileForm } from "./_components/public-profile-form";

export default async function PublicProfileSettingsPage() {
  const session = await getCachedSession();
  if (!session?.user) redirect("/auth");

  const userId = session.user.id;
  const [settings, career, userRow, profileRow] = await Promise.all([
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
        emailVerified: userTable.emailVerified,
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
  ]);

  const details = extractAthleteProfileDetails(profileRow?.customFields);
  const birthYear = details.birthDate ? details.birthDate.slice(0, 4) : "";
  const playerName = userRow?.name ?? session.user.name ?? "";

  return (
    <div className="jb-page">
      <div className="jb-page-inner flex max-w-2xl flex-col gap-4 pb-16">
        <PublicProfileForm
          user={{
            id: userId,
            name: playerName,
            image: userRow?.image ?? session.user.image ?? null,
            emailVerified: Boolean(userRow?.emailVerified),
          }}
          savedHandle={settings?.handle ?? null}
          initial={{
            handle: settings?.handle ?? suggestHandle(playerName, userId),
            isPublic: settings?.isPublic ?? false,
            city: settings?.city ?? "",
            instagram: settings?.instagramHandle ?? "",
            tiktok: details.socialLinks?.tiktok ?? "",
            youtube: details.socialLinks?.youtube ?? "",
            x: details.socialLinks?.x ?? "",
            website: details.socialLinks?.website ?? "",
            bio: details.bio ?? "",
            nationality: details.nationality ?? "",
            birthYear,
            image: userRow?.image ?? session.user.image ?? null,
            openToTeams: settings?.openToTeams ?? false,
            showVerifiedHistory: settings?.showVerifiedHistory ?? true,
          }}
        />
        <CareerEditor entries={career} />
      </div>
    </div>
  );
}

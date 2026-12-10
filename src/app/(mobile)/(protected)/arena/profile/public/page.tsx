import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { getCareerEntries } from "@/db/queries/player-profile";
import { playerPublicProfiles } from "@/db/schema";
import { getCachedSession } from "@/lib/get-session";
import { suggestHandle } from "@/lib/player-profile";
import { CareerEditor } from "./_components/career-editor";
import { PublicProfileForm } from "./_components/public-profile-form";

export default async function PublicProfileSettingsPage() {
  const session = await getCachedSession();
  if (!session?.user) redirect("/auth");

  const userId = session.user.id;
  const [settings, career] = await Promise.all([
    db
      .select()
      .from(playerPublicProfiles)
      .where(eq(playerPublicProfiles.userId, userId))
      .limit(1)
      .then(rows => rows[0] ?? null),
    getCareerEntries(userId),
  ]);

  return (
    <div className="jb-page">
      <div className="jb-page-inner flex max-w-2xl flex-col gap-4 pb-16">
        <PublicProfileForm
          savedHandle={settings?.handle ?? null}
          initial={{
            handle:
              settings?.handle ??
              suggestHandle(session.user.name ?? "", userId),
            isPublic: settings?.isPublic ?? false,
            city: settings?.city ?? "",
            instagram: settings?.instagramHandle ?? "",
            openToTeams: settings?.openToTeams ?? false,
            showVerifiedHistory: settings?.showVerifiedHistory ?? true,
          }}
        />
        <CareerEditor entries={career} />
      </div>
    </div>
  );
}

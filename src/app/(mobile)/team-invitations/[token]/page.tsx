import { MailCheck } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import {
  SCREEN_HEADER_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";
import { readMembershipInvitation } from "@/db/queries/team-membership-invitations";
import { getAuthUser } from "@/lib/action-helpers";
import { AcceptInvitationButton } from "./_components/accept-invitation-button";

export const metadata = { robots: { index: false, follow: false } };

export default async function TeamInvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{43}$/u.test(token)) notFound();

  const actor = await getAuthUser();
  if (!actor)
    redirect(`/auth?next=${encodeURIComponent(`/team-invitations/${token}`)}`);

  const t = await getTranslations("teamInvitation");
  const staff = await getTranslations("teamStaff");
  const nav = await getTranslations("arenaNav");
  const invitation = await readMembershipInvitation(token, actor.id);

  return (
    <main className="jb-page min-h-svh bg-arena-bg text-arena-text">
      <div className="jb-page-inner mx-auto max-w-lg space-y-4 pt-12">
        <ScreenHeader title={t("title")} />
        {invitation ? (
          <section className="space-y-4 rounded-arena-card border border-arena-border bg-arena-surface p-5">
            <h2 className="text-arena-section font-extrabold">
              {invitation.teamName}
            </h2>
            <p className="text-arena-body text-arena-text-sec">
              {invitation.staffTitle
                ? staff(`titles.${invitation.staffTitle}`)
                : t("rosterRole")}
              {invitation.staffTitle && (
                <>
                  {" "}
                  · {t(invitation.joinRoster ? "staffAndRoster" : "staffRole")}
                </>
              )}
            </p>
            {invitation.accepted ? (
              <>
                <output className="block text-arena-body text-arena-text">
                  {t("accepted")}
                </output>
                <Link
                  href={`/arena/team?teamId=${invitation.teamId}`}
                  className={SCREEN_HEADER_ACTION}
                >
                  {t("openTeam")}
                </Link>
              </>
            ) : (
              <AcceptInvitationButton token={token} />
            )}
          </section>
        ) : (
          <ArenaEmptyState
            icon={MailCheck}
            title={t("unavailable")}
            description={t("unavailableDescription")}
            action={
              <Link href="/arena" className={SCREEN_HEADER_ACTION}>
                {nav("arena")}
              </Link>
            }
          />
        )}
      </div>
    </main>
  );
}

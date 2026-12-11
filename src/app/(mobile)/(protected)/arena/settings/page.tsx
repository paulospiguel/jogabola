import { ChevronRight, Settings2 } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { UserMenu } from "@/components/arena/user-menu";
import { getCachedSession } from "@/lib/get-session";
import { listMyTeamSummaries } from "@/lib/team-summaries";
import { SettingsForm } from "./_components/settings-form";

export default async function ArenaSettingsPage() {
  const session = await getCachedSession();

  if (!session?.user) {
    redirect("/auth");
  }

  const t = await getTranslations("settingsPage");
  const myTeams = await listMyTeamSummaries(session.user.id).catch(() => []);
  const activeTeamId = (
    session.session as { teamId?: number | null } | undefined
  )?.teamId;
  const activeTeam =
    myTeams.find(team => team.id === activeTeamId) ?? myTeams[0] ?? null;
  const canOpenTeamSettings = Boolean(activeTeam?.canManage);

  return (
    <div className="jb-page">
      <div className="jb-page-inner">
        <header className="jb-topbar">
          <div>
            <div className="jb-kicker">{t("header.eyebrow")}</div>
            <h1 className="jb-title">{t("header.title")}</h1>
            <p className="mt-1 max-w-xl text-sm text-arena-text-sec">
              {t("header.description")}
            </p>
          </div>
          <UserMenu onlyAvatar />
        </header>

        <div className="max-w-2xl space-y-6">
          {canOpenTeamSettings && activeTeam && (
            <Link
              href={`/arena/team?teamId=${activeTeam.id}`}
              className="press jb-card flex items-center justify-between gap-4 p-4 no-underline transition-colors hover:border-arena-primary/40 hover:bg-arena-surface-el/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-arena-primary/10 text-arena-primary">
                  <Settings2 size={18} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-arena-text">
                    {t("sections.teamSettings.title")}
                  </p>
                  <p className="truncate text-xs text-arena-text-muted">
                    {t("sections.teamSettings.description", {
                      team: activeTeam.name,
                    })}
                  </p>
                </div>
              </div>
              <ChevronRight
                size={18}
                className="shrink-0 text-arena-text-muted"
                aria-hidden="true"
              />
            </Link>
          )}

          <SettingsForm
            initialSettings={{
              locale: (session.user as { locale?: string }).locale || "pt",
              notificationsEnabled:
                (session.user as { notificationsEnabled?: boolean })
                  .notificationsEnabled ?? true,
            }}
          />
        </div>
      </div>
    </div>
  );
}

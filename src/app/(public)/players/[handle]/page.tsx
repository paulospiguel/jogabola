import {
  ArrowRight,
  BadgeCheck,
  EyeOff,
  History,
  LayoutDashboard,
  Pencil,
  Shield,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { cache } from "react";
import { AttributeRadar } from "@/app/(mobile)/(protected)/arena/squads/player/[id]/_components/attribute-radar";
import {
  RADAR_SKILLS,
  SKILL_ICON,
} from "@/app/(mobile)/(protected)/arena/squads/player/[id]/_components/skill-meta";
import { getPublicPlayerProfile } from "@/db/queries/player-profile";
import { getCachedSession } from "@/lib/get-session";
import { PlayerCard } from "./_components/player-card";
import { ProfileActions } from "./_components/profile-actions";

type Props = { params: Promise<{ handle: string }> };

const loadProfile = cache(async (handle: string) => {
  const session = await getCachedSession();
  const viewerId = session?.user?.id ?? null;
  const player = await getPublicPlayerProfile(handle.toLowerCase(), viewerId);
  return { player, viewerId };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const { player } = await loadProfile(handle);
  if (!player) return { robots: { index: false } };

  const t = await getTranslations("playerProfile");
  const title = `${player.name} · JogaBola`;
  const description =
    player.bio ?? t("meta.description", { name: player.name });
  return {
    title,
    description,
    robots: { index: player.isPublished },
    alternates: { canonical: `/players/${player.handle}` },
    openGraph: { title, description, type: "profile" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PublicPlayerPage({ params }: Props) {
  const { handle } = await params;
  const { player, viewerId } = await loadProfile(handle);
  if (!player) notFound();

  const [t, tSelf, tCompany] = await Promise.all([
    getTranslations("playerProfile"),
    getTranslations("arenaSelfAssessment"),
    getTranslations("company"),
  ]);
  const { rating, verified, career } = player;

  const radar = rating
    ? RADAR_SKILLS.map(skill => ({
        key: skill,
        label: tSelf(`skills.${skill}.label`),
        value: rating[skill],
        icon: SKILL_ICON[skill],
      }))
    : [];
  const hasHistory = verified.length > 0 || career.length > 0;
  const totalMatches = verified.reduce((acc, item) => acc + item.matches, 0);
  const totalTeams = verified.length + career.length;

  return (
    <div className="min-h-screen bg-arena-bg">
      {/* Top navigation bar */}
      <header className="sticky top-0 z-20 border-b border-arena-border/70 bg-arena-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
          <Link
            href="/"
            className="press jb-font-esports flex min-h-11 w-fit items-center gap-2 text-[15px] font-black text-arena-text italic"
          >
            <Shield aria-hidden="true" className="size-5 text-arena-primary" />
            {tCompany("name")}
          </Link>

          {viewerId ? (
            <Link
              href="/arena"
              className="press inline-flex h-9 items-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-3.5 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/50"
            >
              <LayoutDashboard aria-hidden="true" className="size-3.5" />
              {t("nav.arena")}
            </Link>
          ) : (
            <Link
              href="/auth?mode=register&next=%2Farena%2Fprofile%2Fpublic"
              className="press inline-flex h-9 items-center gap-1.5 rounded-xl bg-arena-primary px-3.5 text-xs font-black text-arena-on-primary transition-colors hover:bg-arena-primary/90"
            >
              {t("cta.button")}
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 md:py-8">
        {!player.isPublished ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-arena-warning/40 bg-arena-warning/10 px-4 py-3 text-sm text-arena-text">
            <div className="flex items-center gap-2.5">
              <EyeOff
                aria-hidden="true"
                className="size-4 shrink-0 text-arena-warning"
              />
              <p className="font-medium">{t("preview")}</p>
            </div>
            <Link
              href="/arena/profile/public"
              className="press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-arena-primary px-3.5 text-xs font-black text-arena-on-primary transition-colors hover:bg-arena-primary/90"
            >
              {t("actions.publishNow")}
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        ) : null}

        <div className="grid items-start gap-6 md:grid-cols-[340px_minmax(0,1fr)]">
          {/* Left column: Identity Card + Actions */}
          <div className="mx-auto flex w-full max-w-sm flex-col gap-4 md:[@media(min-height:1080px)]:sticky md:top-20">
            <PlayerCard player={player} />
            <ProfileActions
              handle={player.handle}
              name={player.name}
              instagramHandle={player.instagramHandle}
              socialLinks={player.socialLinks}
              isOwner={player.isOwner}
              isPublished={player.isPublished}
              isSignedIn={Boolean(viewerId)}
              initialFollowing={player.isFollowing}
              followers={player.followers}
              following={player.following}
            />
          </div>

          {/* Right column: Summary + Bio + Skills + History */}
          <div className="flex min-w-0 flex-col gap-4">
            {/* Quick Athletic Summary Strip */}
            <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="rounded-2xl border border-arena-border bg-arena-surface p-3.5 shadow-xs sm:p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-arena-text-muted">
                  <Users
                    aria-hidden="true"
                    className="size-3.5 text-arena-primary"
                  />
                  <span>{t("summary.teams")}</span>
                </div>
                <p className="jb-stat-value mt-1.5 text-2xl text-arena-text sm:text-3xl">
                  {totalTeams}
                </p>
              </div>

              <div className="rounded-2xl border border-arena-border bg-arena-surface p-3.5 shadow-xs sm:p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-arena-text-muted">
                  <Trophy
                    aria-hidden="true"
                    className="size-3.5 text-arena-primary"
                  />
                  <span className="[overflow-wrap:anywhere]">
                    {t("summary.matches")}
                  </span>
                </div>
                <p className="jb-stat-value mt-1.5 text-2xl text-arena-text sm:text-3xl">
                  {verified.length ? totalMatches : "—"}
                </p>
              </div>

              <div className="rounded-2xl border border-arena-border bg-arena-surface p-3.5 shadow-xs sm:p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-arena-text-muted">
                  <Sparkles
                    aria-hidden="true"
                    className="size-3.5 text-arena-primary"
                  />
                  <span>{t("card.overall")}</span>
                </div>
                <p className="jb-stat-value mt-1.5 text-2xl text-arena-text sm:text-3xl">
                  {rating ? Math.round(rating.overall * 10) : "—"}
                </p>
              </div>
            </section>

            {/* Bio / About */}
            {player.bio ? (
              <section className="rounded-2xl border border-arena-border bg-arena-surface p-5 shadow-xs">
                <h2 className="jb-kicker mb-2">{t("about")}</h2>
                <p className="whitespace-pre-line text-[15px] leading-relaxed text-arena-text">
                  {player.bio}
                </p>
              </section>
            ) : player.isOwner ? (
              <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-arena-border bg-arena-surface/70 p-5">
                <div className="min-w-0 flex-1">
                  <h2 className="jb-kicker mb-1">{t("about")}</h2>
                  <p className="text-sm text-arena-text-sec">
                    {t("emptyBioOwner")}
                  </p>
                </div>
                <Link
                  href="/arena/profile/public"
                  className="press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-arena-border bg-arena-bg px-3.5 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/50 hover:text-arena-primary"
                >
                  <Pencil aria-hidden="true" className="size-3.5" />
                  {t("actions.addBio")}
                </Link>
              </section>
            ) : null}

            {/* Skills Radar */}
            {rating ? (
              <section className="rounded-2xl border border-arena-border bg-arena-surface p-5 shadow-xs">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 className="jb-kicker">{t("skills")}</h2>
                  <span className="rounded-full border border-arena-border bg-arena-bg px-2.5 py-0.5 text-[11px] font-semibold text-arena-text-muted">
                    {t("card.selfAssessed")}
                  </span>
                </div>
                <AttributeRadar
                  items={radar}
                  summary={radar
                    .map(item => `${item.label} ${item.value}`)
                    .join(", ")}
                />
              </section>
            ) : player.isOwner ? (
              <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-arena-primary/30 bg-arena-primary/5 p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-arena-primary/30 bg-arena-primary/15 text-arena-primary">
                    <Sparkles aria-hidden="true" className="size-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-arena-text">
                      {t("emptySkillsOwnerTitle")}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-arena-text-sec">
                      {t("emptySkillsOwnerSub")}
                    </p>
                  </div>
                </div>
                <Link
                  href="/arena/profile/self-assessment"
                  className="press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-arena-primary px-4 text-xs font-black text-arena-on-primary transition-colors hover:bg-arena-primary/90"
                >
                  {t("settings.completeRating")}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </section>
            ) : null}

            {/* Career & Verified History */}
            <section className="rounded-2xl border border-arena-border bg-arena-surface p-5 shadow-xs">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="jb-kicker mb-0!">{t("history.title")}</h2>
                {hasHistory ? (
                  <span className="text-xs font-semibold text-arena-text-muted">
                    {totalTeams}
                  </span>
                ) : null}
              </div>

              {!hasHistory ? (
                <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-arena-border bg-arena-bg/50 px-4 py-7 text-center">
                  <History
                    aria-hidden="true"
                    className="mb-1 size-7 text-arena-text-muted"
                  />
                  <p className="font-bold text-[14px] text-arena-text">
                    {t("history.emptyTitle")}
                  </p>
                  <p className="max-w-xs text-[13px] text-arena-text-sec">
                    {t("history.emptySub")}
                  </p>
                </div>
              ) : null}

              {verified.length > 0 ? (
                <>
                  <h3 className="mb-2.5 flex items-center gap-1.5 font-bold text-[12px] text-arena-primary">
                    <BadgeCheck aria-hidden="true" className="size-4" />
                    {t("history.verified")}
                  </h3>
                  <ul className="mb-4 flex flex-col gap-2 last:mb-0">
                    {verified.map(item => (
                      <li
                        key={item.teamId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-arena-border/80 bg-arena-bg/60 px-4 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-arena-primary/25 bg-arena-primary/10 text-arena-primary">
                            <Shield aria-hidden="true" className="size-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-bold text-[14px] text-arena-text">
                              {item.teamName}
                            </span>
                            {item.since ? (
                              <span className="text-[12px] text-arena-text-muted">
                                {t("history.since", {
                                  year: String(item.since),
                                })}
                              </span>
                            ) : null}
                          </span>
                        </div>
                        <span className="shrink-0 rounded-full border border-arena-border bg-arena-surface px-2.5 py-1 text-[11px] font-bold text-arena-text-sec">
                          {t("history.matches", { count: item.matches })}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              {career.length > 0 ? (
                <>
                  <h3 className="mb-2.5 font-bold text-[12px] text-arena-text-sec">
                    {t("history.declared")}
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {career.map(item => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-arena-border bg-arena-bg/40 px-4 py-3"
                      >
                        <span className="min-w-0 truncate font-bold text-[14px] text-arena-text">
                          {item.teamName}
                        </span>
                        <span className="shrink-0 rounded-full border border-arena-border bg-arena-surface px-2.5 py-0.5 text-[11px] font-semibold text-arena-text-sec tabular-nums">
                          {item.startYear} –{" "}
                          {item.endYear ?? t("history.present")}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>

            {!viewerId ? (
              <section className="rounded-2xl border border-arena-primary/35 bg-arena-surface p-5 shadow-xs">
                <h2 className="jb-title text-[20px]">{t("cta.title")}</h2>
                <p className="mt-1 mb-4 text-[14px] text-arena-text-sec">
                  {t("cta.sub")}
                </p>
                <Link
                  href="/auth?mode=register&next=%2Farena%2Fprofile%2Fpublic"
                  className="press inline-flex h-11 items-center gap-2 rounded-xl bg-arena-primary px-5 font-black text-[13px] text-arena-on-primary transition-colors hover:bg-arena-primary/90"
                >
                  {t("cta.button")}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </section>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}

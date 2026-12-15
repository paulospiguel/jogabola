import { BadgeCheck, History, Shield } from "lucide-react";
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
    alternates: { canonical: `/j/${player.handle}` },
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

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-5 px-4 py-5 md:py-8">
      <Link
        href="/"
        className="press jb-font-esports flex w-fit items-center gap-2 text-[15px] font-black text-arena-text italic"
      >
        <Shield aria-hidden="true" className="size-5 text-arena-primary" />
        {tCompany("name")}
      </Link>

      {!player.isPublished ? (
        <p className="rounded-xl border border-arena-warning/40 bg-arena-warning/15 px-4 py-3 text-[13px] text-arena-text">
          {t("preview")}
        </p>
      ) : null}

      <div className="grid items-start gap-5 md:grid-cols-[360px_minmax(0,1fr)]">
        <div className="mx-auto flex w-full max-w-sm flex-col gap-4 md:sticky md:top-6">
          <PlayerCard player={player} />
          <ProfileActions
            handle={player.handle}
            name={player.name}
            instagramHandle={player.instagramHandle}
            isOwner={player.isOwner}
            isSignedIn={Boolean(viewerId)}
            initialFollowing={player.isFollowing}
            followers={player.followers}
            following={player.following}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {player.bio ? (
            <section className="jb-card p-5">
              <h2 className="jb-kicker mb-2">{t("about")}</h2>
              <p className="whitespace-pre-line text-[15px] text-arena-text leading-relaxed">
                {player.bio}
              </p>
            </section>
          ) : null}

          {rating ? (
            <section className="jb-card p-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="jb-kicker">{t("skills")}</h2>
                <span className="text-[11px] text-arena-text-muted">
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
          ) : null}

          <section className="jb-card p-5">
            <h2 className="jb-kicker mb-3">{t("history.title")}</h2>

            {!hasHistory ? (
              <div className="flex flex-col items-center gap-1 py-6 text-center">
                <History
                  aria-hidden="true"
                  className="mb-2 size-8 text-arena-text-muted"
                />
                <p className="font-bold text-[14px] text-arena-text">
                  {t("history.emptyTitle")}
                </p>
                <p className="text-[13px] text-arena-text-sec">
                  {t("history.emptySub")}
                </p>
              </div>
            ) : null}

            {verified.length > 0 ? (
              <>
                <h3 className="mb-2 flex items-center gap-1.5 font-bold text-[12px] text-arena-primary">
                  <BadgeCheck aria-hidden="true" className="size-4" />
                  {t("history.verified")}
                </h3>
                <ul className="mb-4 flex flex-col gap-2 last:mb-0">
                  {verified.map(item => (
                    <li
                      key={item.teamId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-arena-border bg-arena-surface px-4 py-3"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-[14px] text-arena-text">
                          {item.teamName}
                        </span>
                        {item.since ? (
                          <span className="text-[12px] text-arena-text-muted">
                            {t("history.since", { year: String(item.since) })}
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-[12px] text-arena-text-sec">
                        {t("history.matches", { count: item.matches })}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {career.length > 0 ? (
              <>
                <h3 className="mb-2 font-bold text-[12px] text-arena-text-sec">
                  {t("history.declared")}
                </h3>
                <ul className="flex flex-col gap-2">
                  {career.map(item => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-arena-border border-dashed px-4 py-3"
                    >
                      <span className="min-w-0 truncate font-bold text-[14px] text-arena-text">
                        {item.teamName}
                      </span>
                      <span className="shrink-0 text-[12px] text-arena-text-sec tabular-nums">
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
            <section className="rounded-2xl border border-arena-primary/35 bg-arena-surface p-5">
              <h2 className="jb-title text-[20px]">{t("cta.title")}</h2>
              <p className="mt-1 mb-4 text-[14px] text-arena-text-sec">
                {t("cta.sub")}
              </p>
              <Link
                href="/auth?mode=register&next=%2Farena%2Fprofile%2Fpublic"
                className="press inline-flex h-11 items-center rounded-xl bg-arena-primary px-5 font-black text-[13px] text-arena-on-primary"
              >
                {t("cta.button")}
              </Link>
            </section>
          ) : null}
        </div>
      </div>
    </main>
  );
}

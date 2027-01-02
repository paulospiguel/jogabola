import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { ScreenHeader } from "@/components/arena/screen-header";
import { listPersonalCallups } from "@/db/queries/personal-callups";
import { formatArenaDate } from "@/lib/arena-date";
import { getCachedSession } from "@/lib/get-session";
import { canReadRosterOnlyEvents } from "@/lib/shared-event-access";

type Game = Awaited<ReturnType<typeof listPersonalCallups>>[number];

const ROW =
  "flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-arena-control border border-arena-border bg-arena-surface p-3";

/** A held place keeps a roster-only event open after leaving the team. */
const holdsPlace = (game: Game) =>
  game.status === "confirmed" || game.status === "reserve";

function GameRow({ game }: { game: Game }) {
  const t = useTranslations("personalCallups");
  const locale = useLocale();
  return (
    <>
      <span className="flex min-w-0 flex-col gap-1">
        <strong className="wrap-anywhere">{game.title}</strong>
        <span className="text-arena-text-sec">
          {game.team} · {formatArenaDate(game.start, locale)}
        </span>
      </span>
      <span className="text-arena-text-sec">
        {t(
          game.eventStatus === "cancelled" || game.eventStatus === "canceled"
            ? "cancelled"
            : game.eventStatus === "completed"
              ? "completed"
              : game.status === "confirmed"
                ? "confirmed"
                : game.status === "unavailable"
                  ? "declined"
                  : game.ended
                    ? "noReply"
                    : game.status === "reserve"
                      ? "waitlisted"
                      : "invited",
        )}
      </span>
    </>
  );
}

export default async function PersonalGamesPage({
  searchParams,
}: {
  searchParams: Promise<{ cancelled?: string }>;
}) {
  const session = await getCachedSession();
  if (!session?.user.id) notFound();

  const [t, ticket, games, { cancelled }] = await Promise.all([
    getTranslations("personalCallups"),
    getTranslations("ticket"),
    listPersonalCallups(session.user.id),
    searchParams,
  ]);
  const teamIds = new Set(
    games
      .filter(game => game.rosterOnly && !holdsPlace(game))
      .map(game => game.teamId),
  );
  const closedTeams = new Set<number>();
  await Promise.all(
    [...teamIds].map(async teamId => {
      if (!(await canReadRosterOnlyEvents(session.user.id, teamId)))
        closedTeams.add(teamId);
    }),
  );
  const canOpen = (game: Game) =>
    !game.rosterOnly || holdsPlace(game) || !closedTeams.has(game.teamId);
  const justCancelled = games.find(
    game => String(game.id) === cancelled && game.status === "unavailable",
  );
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <ScreenHeader
        title={t("games")}
        back={{ href: "/arena", label: t("back") }}
      />
      {justCancelled && (
        <output className="block rounded-arena-control border border-arena-primary bg-arena-surface p-3 font-bold wrap-anywhere">
          {ticket("absent")} · {justCancelled.title}
        </output>
      )}
      {games.length ? (
        <ul className="motion-lineup grid gap-2">
          {games.map(game => (
            <li key={game.id}>
              {canOpen(game) ? (
                <Link
                  className={`press ${ROW}`}
                  href={`/event/${game.shareToken}`}
                >
                  <GameRow game={game} />
                </Link>
              ) : (
                <div className={ROW}>
                  <GameRow game={game} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <ArenaEmptyState
          icon={CalendarDays}
          title={t("emptyGames")}
          description={t("emptyGamesHint")}
          action={
            <Link
              className="press font-semibold text-arena-primary"
              href="/arena"
            >
              {t("back")}
            </Link>
          }
        />
      )}
    </div>
  );
}

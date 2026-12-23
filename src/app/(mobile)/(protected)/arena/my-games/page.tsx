import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { ScreenHeader } from "@/components/arena/screen-header";
import { listPersonalCallups } from "@/db/queries/personal-callups";
import { formatArenaDate } from "@/lib/arena-date";
import { getCachedSession } from "@/lib/get-session";

export default async function PersonalGamesPage() {
  const session = await getCachedSession();
  if (!session?.user.id) notFound();

  const [t, locale, games] = await Promise.all([
    getTranslations("personalCallups"),
    getLocale(),
    listPersonalCallups(session.user.id),
  ]);
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <ScreenHeader
        title={t("games")}
        back={{ href: "/arena", label: t("back") }}
      />
      {games.length ? (
        <ul className="grid gap-2">
          {games.map(game => (
            <li key={game.id}>
              <Link
                className="press flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-arena-control border border-arena-border bg-arena-surface p-3"
                href={`/event/${game.shareToken}`}
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <strong className="wrap-anywhere">{game.title}</strong>
                  <span className="text-arena-text-sec">
                    {game.team} · {formatArenaDate(game.start, locale)}
                  </span>
                </span>
                <span className="text-arena-text-sec">
                  {t(
                    game.eventStatus === "cancelled" ||
                      game.eventStatus === "canceled"
                      ? "cancelled"
                      : game.eventStatus === "completed"
                        ? "completed"
                        : game.status === "confirmed"
                          ? "confirmed"
                          : game.status === "reserve"
                            ? "waitlisted"
                            : "invited",
                  )}
                </span>
              </Link>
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

"use client";

import { CalendarRange, Lock, Swords } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { deleteOpponent, deleteSeason } from "@/actions/clubs.actions";
import { SegmentedControl } from "@/components/arena/segmented-control";
import { formatArenaDate } from "@/lib/arena-date";
import { cn } from "@/lib/utils";
import {
  type SeasonDto,
  useClubOpponents,
  useClubSeasons,
} from "../_hooks/use-club-calendar";
import { dateKeyToNoonUtc } from "../_utils/club-calendar-time";
import { CatalogPanel } from "./catalog-panel";
import { useClub } from "./club-context";
import { ClubLifecyclePanel } from "./club-lifecycle-panel";
import { OpponentFormSheet } from "./opponent-form-sheet";
import { SeasonFormSheet } from "./season-form-sheet";

type Tab = "seasons" | "opponents";
type Editing =
  | { kind: "season"; id: number | null }
  | { kind: "opponent"; id: number | null }
  | null;

/** Seasons and opponents: read for every member, managed by club admins. */
export function ClubSettings() {
  const t = useTranslations("arenaClubCalendar.settings");
  const tSeasons = useTranslations("arenaClubCalendar.seasons");
  const locale = useLocale();
  const { club, isAdmin } = useClub();
  const seasonsQuery = useClubSeasons(club.id);
  const opponentsQuery = useClubOpponents(club.id);
  const [tab, setTab] = useState<Tab>("seasons");
  const [editing, setEditing] = useState<Editing>(null);

  const formatDay = (value: string) =>
    formatArenaDate(dateKeyToNoonUtc(value), locale, {
      showTime: false,
      showYear: true,
      timeZone: "UTC",
    });
  const seasonSub = (season: SeasonDto) => {
    if (season.startsOn && season.endsOn)
      return tSeasons("range", {
        start: formatDay(season.startsOn),
        end: formatDay(season.endsOn),
      });
    if (season.startsOn)
      return tSeasons("from", { start: formatDay(season.startsOn) });
    if (season.endsOn)
      return tSeasons("until", { end: formatDay(season.endsOn) });
    return tSeasons("noDates");
  };

  const editingSeason =
    editing?.kind === "season" && editing.id !== null
      ? (seasonsQuery.data?.find(s => s.id === editing.id) ?? null)
      : null;
  const editingOpponent =
    editing?.kind === "opponent" && editing.id !== null
      ? (opponentsQuery.data?.find(o => o.id === editing.id) ?? null)
      : null;

  const isArchived = club.archivedAt !== null;
  const canManageCatalog = isAdmin && !isArchived;

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col gap-4">
      {!isAdmin && (
        <p
          role="note"
          className="flex min-w-0 max-w-full items-start gap-2 rounded-arena-control border border-arena-border bg-arena-surface px-3 py-2.5 text-arena-meta text-arena-text-sec"
        >
          <Lock size={14} className="mt-px shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 break-words">
            {t("readOnlyNotice")}
          </span>
        </p>
      )}

      <SegmentedControl
        buttonClassName="h-auto min-h-11 min-w-0 flex-auto px-2 py-2 whitespace-normal wrap-anywhere"
        ariaLabel={t("tabsLabel")}
        value={tab}
        onChange={setTab}
        options={[
          { id: "seasons", label: t("seasonsTab"), icon: CalendarRange },
          { id: "opponents", label: t("opponentsTab"), icon: Swords },
        ]}
        className="max-w-full flex-wrap self-start md:hidden"
      />

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 md:items-start">
        <CatalogPanel
          kind="seasons"
          clubId={club.id}
          icon={CalendarRange}
          className={cn(tab !== "seasons" && "hidden md:block")}
          items={seasonsQuery.data?.map(s => ({
            id: s.id,
            name: s.name,
            sub: seasonSub(s),
            usage: s.fixtureCount,
          }))}
          isLoading={seasonsQuery.isLoading}
          isFetching={seasonsQuery.isFetching}
          error={seasonsQuery.error}
          onRetry={() => void seasonsQuery.refetch()}
          canManage={canManageCatalog}
          onCreate={() => setEditing({ kind: "season", id: null })}
          onEdit={id => setEditing({ kind: "season", id })}
          deleteItem={id => deleteSeason({ seasonId: id })}
          inUseCode="SEASON_IN_USE"
        />
        <CatalogPanel
          kind="opponents"
          clubId={club.id}
          icon={Swords}
          className={cn(tab !== "opponents" && "hidden md:block")}
          items={opponentsQuery.data?.map(o => ({
            id: o.id,
            name: o.name,
            usage: o.fixtureCount,
          }))}
          isLoading={opponentsQuery.isLoading}
          isFetching={opponentsQuery.isFetching}
          error={opponentsQuery.error}
          onRetry={() => void opponentsQuery.refetch()}
          canManage={canManageCatalog}
          onCreate={() => setEditing({ kind: "opponent", id: null })}
          onEdit={id => setEditing({ kind: "opponent", id })}
          deleteItem={id => deleteOpponent({ opponentId: id })}
          inUseCode="OPPONENT_IN_USE"
        />
      </div>

      {/* Constrain child ClubLifecyclePanel cards and flex inputs against narrow mobile viewports */}
      <div className="w-full min-w-0 max-w-full [&_.jb-card]:min-w-0 [&_.relative]:min-w-0 [&_input]:min-w-0">
        {/* Mounted once the catalogs settle so their skeleton-to-content height change never pushes it. */}
        {!seasonsQuery.isLoading && !opponentsQuery.isLoading && (
          <ClubLifecyclePanel clubId={club.id} />
        )}
      </div>

      {editing?.kind === "season" && (
        <SeasonFormSheet
          clubId={club.id}
          season={editingSeason}
          onClose={() => setEditing(null)}
        />
      )}
      {editing?.kind === "opponent" && (
        <OpponentFormSheet
          clubId={club.id}
          opponent={editingOpponent}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

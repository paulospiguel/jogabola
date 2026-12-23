import { Pencil, Plus } from "lucide-react";

interface RosterGroup {
  id: string;
  name: string;
  playerIds: string[];
}

type TranslationFn = (
  key: string,
  values?: Record<string, string | number | Date>,
) => string;

interface SquadGroupsStripProps {
  groups: RosterGroup[];
  onCreateGroup: () => void;
  onEditGroup: (group: RosterGroup) => void;
  t: TranslationFn;
}

export function SquadGroupsStrip({
  groups,
  onCreateGroup,
  onEditGroup,
  t,
}: SquadGroupsStripProps) {
  if (groups.length === 0) {
    return null;
  }

  return (
    <div className="w-full min-w-0 max-w-full shrink-0 px-4 pb-3">
      <div className="w-full min-w-0 max-w-full rounded-arena-card border border-arena-border bg-arena-surface p-3">
        <div className="mb-2 flex min-w-0 items-center justify-between gap-2">
          <span className="min-w-0 truncate text-arena-label font-black uppercase tracking-widest text-arena-text-muted">
            {t("groups.title")}
          </span>
          <button
            type="button"
            className="flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap px-2 text-arena-label text-arena-text-sec transition-colors hover:text-arena-primary"
            onClick={onCreateGroup}
          >
            <Plus size={11} className="shrink-0" />
            <span>{t("groups.new")}</span>
          </button>
        </div>
        <div className="flex w-full min-w-0 max-w-full gap-2 overflow-x-auto pb-0.5 scrollbar-none">
          {groups.map(group => (
            <div
              key={group.id}
              className="flex min-h-11 max-w-[240px] shrink-0 items-center gap-2 rounded-arena-control border border-arena-border bg-arena-bg py-1 pr-1 pl-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-arena-meta font-bold text-arena-text">
                  {group.name}
                </div>
                <div className="truncate text-arena-label text-arena-text-muted">
                  {t("groups.count", { count: group.playerIds.length })}
                </div>
              </div>
              <button
                type="button"
                aria-label={t("groups.edit")}
                className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-arena-badge border border-arena-border bg-arena-surface text-arena-text-muted transition-colors hover:text-arena-primary active:scale-[0.97] sm:min-h-8 sm:min-w-8"
                onClick={() => onEditGroup(group)}
              >
                <Pencil size={11} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

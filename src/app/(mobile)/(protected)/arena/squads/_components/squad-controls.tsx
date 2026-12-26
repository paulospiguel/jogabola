"use client";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ChevronRight,
  Clock3,
  LayoutGrid,
  List,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import type { SquadPlayer } from "@/hooks/use-squad";
import type { useSquadClientState } from "../_hooks/use-squad-client-state";
import {
  filterSquad,
  SECTOR_ORDER,
  summarizeSquadVerification,
} from "../_utils/squad-sectors";

type State = ReturnType<typeof useSquadClientState>;

export function SquadHero({
  players,
  toggle,
  pending,
}: {
  players: SquadPlayer[];
  toggle: () => void;
  pending: boolean;
}) {
  const t = useTranslations("arenaSquad"),
    s = useTranslations("plantel");
  const counts = summarizeSquadVerification(players);
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 280], [0, 38]);
  const reduce = useReducedMotion();
  return (
    <div className="sq-hero">
      <motion.div
        aria-hidden
        className="sq-photo"
        style={{ y: reduce ? 0 : y }}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M1 1l8 8m-8 0 8-8M48 51l10 4 2-10" />
        <path strokeDasharray="5 5" d="M15 10Q51 26 58 55" />
      </svg>
      <h2>
        <strong>{counts.total}</strong> {s("athletes", { count: counts.total })}
      </h2>
      <p>
        <ShieldCheck size={18} />
        {t("summary.verified", { count: counts.verified })}
      </p>
      <button
        type="button"
        className="press"
        disabled={!counts.pending}
        aria-pressed={pending}
        onClick={toggle}
      >
        <Clock3 size={18} />
        {t("summary.pending", { count: counts.pending })}
        {counts.pending > 0 &&
          (pending ? <X size={16} /> : <ChevronRight size={16} />)}
      </button>
    </div>
  );
}
export function SquadControls({ state }: { state: State }) {
  const t = useTranslations("arenaSquad"),
    s = useTranslations("plantel");
  const { cards, setCards, search, setSearch, filters, setFilters, setPanel } =
    state;
  const { manage } = state;
  const counts = Object.fromEntries(
    (["all", "GK", "DEF", "MID", "FWD"] as const).map(pos => [
      pos,
      filterSquad(state.players, search, { ...filters, position: pos }, manage)
        .length,
    ]),
  );
  return (
    <>
      <div className="sq-toolbar">
        <div className="sq-search">
          <Search size={20} />
          <input
            aria-label={s("search")}
            placeholder={s("search")}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button
              className="press"
              type="button"
              aria-label={t("search.clearSearch")}
              onClick={() => setSearch("")}
            >
              <X size={19} />
            </button>
          )}
        </div>
        <fieldset aria-label={t("view.label")} className="sq-switch">
          {[List, LayoutGrid].map((Icon, i) => (
            <button
              type="button"
              className="press"
              key={i ? "cards" : "list"}
              onClick={() => setCards(!!i)}
              aria-label={t(i ? "view.cards" : "view.list")}
              aria-pressed={!!i === cards}
            >
              <Icon size={21} />
            </button>
          ))}
        </fieldset>
      </div>
      <fieldset className="sq-positions" aria-label={t("positions.all")}>
        {(["all", "GK", "DEF", "MID", "FWD"] as const).map(pos => (
          <button
            type="button"
            className="press"
            key={pos}
            aria-pressed={filters.position === pos}
            aria-label={t("filters.chipLabel", {
              position:
                pos === "all" ? t("positions.all") : t(`positions.${pos}`),
              count: counts[pos],
            })}
            onClick={() => setFilters({ ...filters, position: pos })}
          >
            <span>
              {pos === "all" ? t("filters.all") : t(`positionShort.${pos}`)}
            </span>
            <b aria-hidden="true">{counts[pos]}</b>
          </button>
        ))}
        <button
          type="button"
          className="press"
          aria-haspopup="dialog"
          aria-label={s("filter")}
          onClick={() => setPanel("filters")}
        >
          <SlidersHorizontal size={20} />
          {(filters.position !== "all" || filters.verification !== "all") && (
            <i />
          )}
        </button>
      </fieldset>
    </>
  );
}
export function SquadFiltersSheet({
  state,
  manage,
  close,
}: {
  state: State;
  manage: boolean;
  close: () => void;
}) {
  const t = useTranslations("arenaSquad"),
    s = useTranslations("plantel");
  const [draft, setDraft] = useState(state.filters);
  const count = filterSquad(state.players, state.search, draft, manage).length;
  return (
    <BottomSheet title={s("filter")} onClose={close} noPad>
      <div className="sq-sheet">
        <fieldset>
          <legend>{s("position")}</legend>
          <div className="sq-choices">
            {(["all", ...SECTOR_ORDER] as const).map(pos => (
              <button
                type="button"
                key={pos}
                className="press"
                aria-pressed={draft.position === pos}
                onClick={() => setDraft({ ...draft, position: pos })}
              >
                {pos === "all" ? t("positions.all") : t(`sectors.${pos}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{s("verification")}</legend>
          <div className="sq-switch">
            {(["all", "verified", "pending"] as const).map(v => (
              <button
                key={v}
                type="button"
                className="press"
                aria-pressed={draft.verification === v}
                onClick={() => setDraft({ ...draft, verification: v })}
              >
                {v === "pending"
                  ? t("status.pendingVerify")
                  : t(`filters.${v}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <button
          type="button"
          className="press sq-main"
          onClick={() => {
            state.setFilters(draft);
            close();
          }}
        >
          {s("show", { count })}
          <ArrowRight size={18} />
        </button>
        <button
          type="button"
          className="press sq-link"
          onClick={() => {
            state.clear();
            close();
          }}
        >
          {t("filters.clear")}
        </button>
      </div>
    </BottomSheet>
  );
}

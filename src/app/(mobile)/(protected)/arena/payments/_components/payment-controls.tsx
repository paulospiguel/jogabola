"use client";
import { CalendarDays, List, Search, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { OptionPicker } from "@/components/arena/option-picker";
import type { Charge } from "@/hooks/use-payments";
import { useChargeFormat } from "../_hooks/use-charge-format";
import {
  clearFilter,
  type Filter,
  groupCharges,
  order,
  selectCharges,
  totalLabel,
} from "../ledger";

interface ControlProps {
  personal: boolean;
  filter: Filter;
  reset: () => void;
  show: () => void;
  search: string;
  setSearch: (q: string) => void;
  byEvent: boolean;
  setByEvent: (value: boolean) => void;
  toggle: boolean;
  rows: Charge[];
}
export function Controls({
  personal,
  filter,
  reset,
  show,
  search,
  setSearch,
  byEvent,
  setByEvent,
  toggle,
  rows,
}: ControlProps) {
  const { t, c, event } = useChargeFormat();
  const count = Number(filter.status !== "all") + Number(!!filter.eventId);
  const selected = rows.find(p => p.event.id === filter.eventId);
  return (
    <div className="pay-controls">
      <div className="pay-tools">
        <div className="pay-search">
          <Search size={20} />
          <input
            aria-label={t(personal ? "eventSearch" : "search")}
            placeholder={t(personal ? "eventSearch" : "search")}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              aria-label={c("clear")}
              className="press pay-icon"
              onClick={() => setSearch("")}
            >
              <X size={17} />
            </button>
          )}
        </div>
        <button type="button" className="press pay-secondary" onClick={show}>
          <SlidersHorizontal size={18} />
          {t("filters")}
          {count > 0 && ` · ${count}`}
        </button>
      </div>
      {count > 0 && (
        <div className="pay-active">
          <button type="button" className="press pay-secondary" onClick={show}>
            {[
              filter.status !== "all" && t(`group_${filter.status}`),
              selected && event(selected),
            ]
              .filter(Boolean)
              .join(" · ")}
          </button>
          <button type="button" className="press pay-link" onClick={reset}>
            {t("clearAll")}
          </button>
        </div>
      )}
      {toggle && (
        <div className="pay-toggle">
          {[false, true].map(value => (
            <button
              type="button"
              key={String(value)}
              className="press"
              aria-pressed={byEvent === value}
              onClick={() => setByEvent(value)}
            >
              {value ? <CalendarDays size={17} /> : <List size={18} />}
              {value ? t("byEvent") : t("byStatus")}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function FilterSheet({
  includeClosed,
  rows,
  filter,
  apply,
  close,
  search,
}: {
  rows: Charge[];
  filter: Filter;
  apply: (v: Filter) => void;
  close: () => void;
  search: string;
  includeClosed: boolean;
}) {
  const { t, p, event, money } = useChargeFormat();
  const [draft, setDraft] = useState(filter);
  const matches = selectCharges(rows, search, draft, includeClosed);
  return (
    <BottomSheet title={t("filterTitle")} onClose={close} noPad>
      <div className="pay-sheet">
        <fieldset>
          <legend>{p("table.status")}</legend>
          <div className="pay-pills">
            {(["all", ...order] as const).map(s => (
              <button
                type="button"
                className="press"
                key={s}
                aria-pressed={draft.status === s}
                onClick={() => setDraft({ ...draft, status: s })}
              >
                {s === "all" ? p("filters.all") : t(`group_${s}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <label htmlFor="pay-event-filter">
          {t("callup")}
          <OptionPicker
            id="pay-event-filter"
            title={t("callup")}
            value={String(draft.eventId)}
            onValueChange={next =>
              setDraft({ ...draft, eventId: Number(next) })
            }
            options={[
              { value: "0", label: t("allEvents") },
              ...groupCharges(rows, p => p.event.id).map(([row]) => ({
                value: String(row.event.id),
                label: event(row),
              })),
            ]}
          />
        </label>
        <p className="pay-pair" aria-live="polite">
          {t("count", { count: matches.length })}
          <strong>{totalLabel(matches, money)}</strong>
        </p>
        <button
          type="button"
          className="pay-main press"
          onClick={() => apply(draft)}
        >
          {t("show", { count: matches.length })}
        </button>
        <button
          type="button"
          className="pay-link press"
          onClick={() => apply(clearFilter)}
        >
          {t("clearFilters")}
        </button>
      </div>
    </BottomSheet>
  );
}

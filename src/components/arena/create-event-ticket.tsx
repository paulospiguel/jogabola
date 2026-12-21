"use client";

import { format } from "date-fns";
import { MapPin, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Loader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";
import type {
  CreateEventFormState,
  SetFormField,
} from "./create-event-form-types";

interface TicketProps {
  form: CreateEventFormState;
  set: SetFormField;
  audience: string;
  onInvite: () => void;
  loading: boolean;
  busy: boolean;
}

export function CreateEventTicket({
  form,
  set,
  audience,
  onInvite,
  loading,
  busy,
}: TicketProps) {
  const t = useTranslations("arenaCreateEvent");
  const locale = useLocale();
  const start = form.startDate;
  const row =
    "mb-0! flex min-h-[4.125rem] flex-col justify-center gap-0.5 text-sm text-arena-text-sec focus-within:ring-2 focus-within:ring-inset focus-within:ring-arena-primary";
  const value =
    "min-w-0 w-full p-0! min-h-0! bg-transparent font-semibold text-base text-arena-text outline-none";
  return (
    <>
      <div className="overflow-hidden rounded-xl border border-arena-border/70 bg-arena-surface shadow-sm">
        {/* biome-ignore lint/performance/noImgElement: covers may use a user-provided storage URL */}
        <img
          src={form.coverImageUrl || "/images/callup-field.webp"}
          alt=""
          className="aspect-[2.56] w-full object-cover object-[center_30%]"
        />
        <div className="px-5">
          <label className={cn(row, "min-h-[4.75rem]")}>
            {t("ticket.title")}
            <input
              required
              className={cn(value, "jb-font-esports text-2xl font-bold")}
              value={form.title}
              onChange={e => set("title", e.target.value)}
              placeholder={t(
                form.type === "training"
                  ? "placeholders.training"
                  : "placeholders.match",
              )}
            />
          </label>
          <div className="grid grid-cols-2 divide-x divide-arena-border/60 border-y border-arena-border/60">
            {(["date", "time"] as const).map(kind => {
              const date = kind === "date";
              return (
                <label
                  key={kind}
                  className={cn(row, "relative min-w-0", !date && "pl-4")}
                >
                  {t(`labels.${kind}`)}
                  <span
                    aria-hidden
                    className="text-base font-semibold text-arena-text"
                  >
                    {start &&
                      (date
                        ? start.toLocaleDateString(locale, {
                            day: "numeric",
                            month: "long",
                          })
                        : format(start, "HH:mm"))}
                  </span>
                  <input
                    aria-label={t(`labels.${kind}`)}
                    type={kind}
                    min={date ? format(new Date(), "yyyy-MM-dd") : undefined}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                    value={
                      start ? format(start, date ? "yyyy-MM-dd" : "HH:mm") : ""
                    }
                    onClick={e => {
                      if (
                        e.isTrusted &&
                        navigator.userActivation?.isActive &&
                        e.currentTarget.showPicker
                      )
                        e.currentTarget.showPicker();
                    }}
                    onChange={e => {
                      if (!e.target.value || !start) return;
                      const parts = e.target.value.split(/[-:]/).map(Number);
                      const next = new Date(start);
                      if (date)
                        next.setFullYear(parts[0], parts[1] - 1, parts[2]);
                      else next.setHours(parts[0], parts[1]);
                      set("startDate", next);
                    }}
                  />
                </label>
              );
            })}
          </div>
          <label className={cn(row, "min-h-[4.5rem]")}>
            {t("labels.location")}
            <span className="flex items-center gap-1">
              <MapPin size={17} />
              <input
                required
                className={value}
                value={form.location}
                placeholder={t("placeholders.location")}
                onChange={e => set("location", e.target.value)}
              />
            </span>
          </label>
        </div>
        <div className="relative mx-4 border-t border-dashed border-arena-border">
          {["-left-8", "-right-8"].map(side => (
            <span
              key={side}
              className={cn(
                "absolute top-0 size-7 -translate-y-1/2 rounded-full border border-arena-border/70 bg-arena-bg arena-light:bg-arena-primary/5",
                side,
              )}
            />
          ))}
          <button
            type="button"
            className={cn(
              row,
              "press w-full min-h-[4.75rem] items-start px-1 text-left",
            )}
            disabled={loading}
            aria-busy={busy}
            onClick={onInvite}
          >
            {t("ticket.invite")}
            <span className="flex items-center gap-1 text-base font-semibold text-arena-text">
              {busy ? <Loader /> : <Users size={17} />}
              {audience}
            </span>
          </button>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 rounded-xl border border-arena-border p-0.5">
        {(["game", "training", "other"] as const).map(type => (
          <button
            type="button"
            key={type}
            onClick={() => set("type", type)}
            aria-pressed={form.type === type}
            className="press min-h-11 rounded-lg text-base font-bold text-arena-text transition-colors aria-pressed:bg-arena-primary aria-pressed:text-arena-on-primary"
          >
            {t(`types.${type}.label`)}
          </button>
        ))}
      </div>
    </>
  );
}

"use client";

import { ChevronDown, Settings2, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/utils";

import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import type {
  CreateEventFormState,
  SetFormField,
} from "./create-event-form-types";
import { ScheduleTypeFields } from "./create-event-schedule-type-fields";

interface CreateEventStepDetailsProps {
  form: Pick<
    CreateEventFormState,
    | "startDate"
    | "location"
    | "maxPlayers"
    | "rosterOnly"
    | "scheduleType"
    | "endDate"
    | "recurrence"
    | "recurrenceEndDate"
  >;
  inputFee: string;
  feeInvalid: boolean;
  set: SetFormField;
  onFeeChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFeeFocus: () => void;
  onFeeBlur: () => void;
  t: ReturnType<typeof useTranslations<"arenaCreateEvent">>;
  single?: boolean;
}

export function CreateEventStepDetails({
  form,
  inputFee,
  feeInvalid,
  set,
  onFeeChange,
  onFeeFocus,
  onFeeBlur,
  t,
  single,
}: CreateEventStepDetailsProps) {
  const c = useTranslations("callups");
  const [showOptional, setShowOptional] = useState(
    () => form.scheduleType !== "fixed" || feeInvalid,
  );
  const optionalFields = (
    <>
      <div>
        <Label
          className="mb-1.5 text-arena-body font-bold text-arena-text-sec block px-0.5"
          htmlFor="event-max-players"
        >
          {t("labels.maxPlayers")}
        </Label>
        <Select
          defaultValue="14"
          onValueChange={value => set("maxPlayers", value)}
          value={form.maxPlayers}
        >
          <SelectTrigger
            id="event-max-players"
            className="h-11 w-full rounded-arena-control border-arena-border bg-arena-bg/50 text-arena-body text-arena-text font-semibold"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-arena-bg-sec border-arena-border">
            {["6", "8", "10", "11", "14", "16", "20", "22"].map(n => (
              <SelectItem
                key={n}
                value={n}
                className="press min-h-11 text-arena-body"
              >
                {t("playersCount", { count: n })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label
          className="mb-1.5 text-arena-meta font-bold text-arena-text-sec block px-0.5"
          htmlFor="event-fee"
        >
          {t("labels.fee")}
        </Label>
        <Input
          id="event-fee"
          inputMode="decimal"
          aria-invalid={feeInvalid}
          aria-describedby={feeInvalid ? "callup-fee-error" : undefined}
          onChange={onFeeChange}
          onFocus={onFeeFocus}
          onBlur={onFeeBlur}
          placeholder={t("placeholders.fee")}
          value={inputFee}
          className="h-11 rounded-arena-control border-arena-border bg-arena-bg/50 text-arena-body text-arena-text font-semibold focus-visible:ring-arena-primary/45"
        />
        {feeInvalid && (
          <p
            id="callup-fee-error"
            role="alert"
            className="mt-1 text-arena-body font-bold text-arena-danger"
          >
            {c("checkFee")}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between rounded-arena-control border border-arena-border bg-arena-bg/30 p-4 transition-all mt-1">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <span className="grid size-8 shrink-0 place-items-center rounded-arena-control border border-arena-border bg-arena-surface text-arena-text-sec">
            <Users size={15} />
          </span>
          <div className="min-w-0 flex-1">
            <span className="block text-arena-body font-extrabold text-arena-text leading-none">
              {t("labels.private")}
            </span>
            <span className="mt-1.5 block text-arena-body text-arena-text-sec leading-snug">
              {c("rosterAccess")}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => set("rosterOnly", !form.rosterOnly)}
          className={cn(
            "press w-11 h-6 border-y-[10px] border-transparent bg-clip-padding box-content rounded-full p-0.5 transition-colors duration-200 shrink-0",
            form.rosterOnly ? "bg-arena-primary" : "bg-arena-border",
          )}
          aria-label={t("access.togglePrivate")}
          aria-pressed={form.rosterOnly}
        >
          <span
            className={cn(
              "block size-5 rounded-full bg-white shadow-sm transition-transform duration-200",
              form.rosterOnly ? "translate-x-5" : "translate-x-0",
            )}
          />
        </button>
      </div>
    </>
  );

  return (
    <section className="border-b border-arena-border/60">
      <button
        type="button"
        aria-expanded={showOptional}
        onClick={() => setShowOptional(v => !v)}
        className="press flex min-h-12 w-full items-center justify-between text-arena-section font-bold text-arena-text"
      >
        <Settings2 size={18} />
        {t("ticket.advanced")}
        <span>
          {c("capacity")} · {form.maxPlayers}
        </span>
        <ChevronDown
          size={18}
          className={cn("transition-transform", showOptional && "rotate-180")}
        />
      </button>
      {!showOptional && feeInvalid && (
        <p role="alert" className="mb-3 text-arena-body text-arena-danger">
          {c("checkFee")}
        </p>
      )}
      {showOptional && (
        <div className="flex flex-col gap-4 pb-5">
          <ScheduleTypeFields single={single} form={form} set={set} t={t} />
          {optionalFields}
        </div>
      )}
    </section>
  );
}

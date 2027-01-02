"use client";

import { Calendar, MapPin, Repeat, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatArenaDate } from "@/lib/arena-date";
import { generateRecurringOccurrences } from "@/lib/event-recurrence";
import { JbAvatar } from "./avatar";
import type { CreateEventFormState } from "./create-event-form-types";
import { FixturePhoto } from "./fixture-photo";

interface CreateEventStepConfirmProps {
  teamName?: string;
  form: Pick<
    CreateEventFormState,
    | "type"
    | "title"
    | "maxPlayers"
    | "priceCents"
    | "rosterOnly"
    | "coverImageUrl"
    | "startDate"
    | "location"
    | "scheduleType"
    | "endDate"
    | "recurrence"
    | "recurrenceEndDate"
  >;
  rosterPlayers: { id: string; name: string }[];
  selectedPlayerIds: string[];
  t: ReturnType<typeof useTranslations<"arenaCreateEvent">>;
}

function getScheduleSummary(
  form: CreateEventStepConfirmProps["form"],
  t: CreateEventStepConfirmProps["t"],
  locale: string,
) {
  if (form.scheduleType === "range" && form.startDate && form.endDate) {
    const start = formatArenaDate(form.startDate, locale, { showTime: false });
    const end = formatArenaDate(form.endDate, locale, { showYear: true });
    return t("confirm.rangeSummary", { start, end });
  }

  if (form.scheduleType === "recurring" && form.startDate) {
    const frequency = t(`recurrence.${form.recurrence}`);
    if (!form.recurrenceEndDate) {
      return t("confirm.recurringIndeterminateSummary", { frequency });
    }
    const end = formatArenaDate(form.recurrenceEndDate, locale, {
      showTime: false,
      showYear: true,
    });
    const result = generateRecurringOccurrences({
      start: form.startDate,
      frequency: form.recurrence === "monthly" ? "monthly" : "weekly",
      endDate: form.recurrenceEndDate,
    });
    const count = result.success ? result.occurrences.length : 0;
    return t("confirm.recurringSummary", { frequency, end, count });
  }

  return null;
}

export function CreateEventStepConfirm({
  form,
  teamName,
  rosterPlayers,
  selectedPlayerIds,
  t,
}: CreateEventStepConfirmProps) {
  const c = useTranslations("callups");
  const workflow = useTranslations("callupWorkflow");
  const locale = useLocale();
  const scheduleSummary = getScheduleSummary(form, t, locale);

  return (
    <div className="callup-review">
      <div className="callup-banner">
        <FixturePhoto cover={form.coverImageUrl} eventType={form.type} />
        <span>{t(`types.${form.type}.label`)}</span>
        <h3>{form.title}</h3>
        <div>
          {teamName}
          <b>{c("places", { count: Number(form.maxPlayers) })}</b>
        </div>
      </div>
      <div className="callup-line">
        <Calendar size={20} />
        <div>
          {c("when")}
          <strong>
            {form.startDate
              ? formatArenaDate(form.startDate, locale, { showYear: true })
              : t("confirm.noDate")}
          </strong>
        </div>
      </div>
      {scheduleSummary && (
        <div className="callup-line">
          <Repeat size={19} />
          {scheduleSummary}
        </div>
      )}
      <div className="callup-line">
        <MapPin size={20} />
        <div>
          {t("labels.location")}
          <strong>{form.location}</strong>
        </div>
      </div>
      {form.priceCents > 0 && (
        <div className="callup-line">
          {t("labels.fee")}
          <strong>
            {new Intl.NumberFormat(locale === "pt" ? "pt-PT" : locale, {
              style: "currency",
              currency: "EUR",
            }).format(form.priceCents / 100)}
          </strong>
        </div>
      )}
      {form.rosterOnly && <p className="callup-line">{c("rosterAccess")}</p>}
      <div className="callup-line">
        <Users size={20} />
        <div>
          {t("ticket.invite")}
          <strong>
            {selectedPlayerIds.length
              ? c("selected", { count: selectedPlayerIds.length })
              : c("noInvites")}
          </strong>
        </div>
      </div>
      {selectedPlayerIds.length > 0 && (
        <p className="callup-over">{workflow("createSends")}</p>
      )}
      {selectedPlayerIds.length > Number(form.maxPlayers) && (
        <p className="callup-over">{c("over")}</p>
      )}
      {selectedPlayerIds.length ? (
        <ul>
          {rosterPlayers
            .filter(p => selectedPlayerIds.includes(p.id))
            .map(p => (
              <li key={p.id}>
                <JbAvatar name={p.name} size={26} />
                {p.name}
              </li>
            ))}
        </ul>
      ) : (
        <p className="callup-hint">{c("later")}</p>
      )}
    </div>
  );
}

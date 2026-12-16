"use client";
import { ArrowDown, ArrowUp, CalendarDays, Handshake } from "lucide-react";
import { useTranslations } from "next-intl";
import { Media } from "./media";
import { localDate, type PageData, placements, sections } from "./model";

const guides = {
  roster: "guideRoster",
  history: "guideHistory",
  stats: "guideStats",
  scorers: "guideScorers",
  trophies: "guideTrophies",
} as const;
export interface EventOption {
  title: string;
  place: string;
  date: Date;
}
interface Props {
  p: PageData;
  update: (changes: Partial<PageData>) => void;
}
export function Content({
  p,
  update,
  events,
}: Props & { events: EventOption[] }) {
  const t = useTranslations("teamPage");
  const move = (index: number, delta: number) => {
    const next = [...p.sections];
    next.splice(index + delta, 0, ...next.splice(index, 1));
    update({ sections: next });
  };
  return (
    <details>
      <summary className="press">
        <CalendarDays size={18} />
        {t("sections")}
      </summary>
      <p>{t("privacy")}</p>
      {[...p.sections, ...sections.filter(k => !p.sections.includes(k))].map(
        (k, index) => {
          const enabled = p.sections.includes(k);
          return (
            <div key={k}>
              <div className="flex items-center gap-2">
                <label className="flex-1">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={() =>
                      update({
                        sections: enabled
                          ? p.sections.filter(s => s !== k)
                          : [...p.sections, k],
                      })
                    }
                  />
                  {t(k)}
                </label>
                {enabled &&
                  [-1, 1].map(delta => (
                    <button
                      key={delta}
                      className="press"
                      disabled={!p.sections[index + delta]}
                      aria-label={`${t(delta === 1 ? "down" : "up")} ${t(k)}`}
                      onClick={() => move(index, delta)}
                    >
                      {delta === 1 ? (
                        <ArrowDown size={16} />
                      ) : (
                        <ArrowUp size={16} />
                      )}
                    </button>
                  ))}
              </div>
              {enabled &&
                (k === "agenda" ? (
                  <>
                    {p.agenda.map((item, i) => (
                      <fieldset key={i}>
                        {(["title", "date", "place"] as const).map(f => (
                          <label key={f}>
                            {t(f === "title" ? "game" : f)}
                            <input
                              type={f === "date" ? "datetime-local" : "text"}
                              maxLength={90}
                              value={item[f]}
                              onChange={e =>
                                update({
                                  agenda: p.agenda.map((g, j) =>
                                    i === j ? { ...g, [f]: e.target.value } : g,
                                  ),
                                })
                              }
                            />
                          </label>
                        ))}
                        <button
                          className="press"
                          onClick={() =>
                            update({
                              agenda: p.agenda.filter((_, j) => i !== j),
                            })
                          }
                        >
                          {t("remove")}
                        </button>
                      </fieldset>
                    ))}
                    {p.agenda.length < 30 && (
                      <>
                        <button
                          className="press"
                          onClick={() =>
                            update({
                              agenda: [
                                ...p.agenda,
                                { title: "", place: "", date: "" },
                              ],
                            })
                          }
                        >
                          {t("addGame")}
                        </button>
                        {!!events.length && (
                          <select
                            aria-label={t("import")}
                            value=""
                            onChange={e => {
                              const event = events[Number(e.target.value)];
                              if (event)
                                update({
                                  agenda: [
                                    ...p.agenda,
                                    {
                                      title: event.title.slice(0, 90),
                                      date: localDate(event.date),
                                      place: event.place.slice(0, 90),
                                    },
                                  ],
                                });
                            }}
                          >
                            <option value="" disabled>
                              {t("import")}
                            </option>
                            {events.map((event, j) => (
                              <option value={j} key={event.title + event.date}>
                                {event.title} · {localDate(event.date)}
                              </option>
                            ))}
                          </select>
                        )}
                      </>
                    )}
                  </>
                ) : k === "gallery" ? (
                  <>
                    {p.gallery.map((img, i) => (
                      <Media
                        key={i}
                        label={t("photo")}
                        value={img}
                        width={760}
                        onChange={v =>
                          update({
                            gallery: p.gallery
                              .map((s, j) => (i === j ? v : s))
                              .filter(Boolean),
                          })
                        }
                      />
                    ))}
                    {p.gallery.length < 8 && (
                      <Media
                        label={t("addPhoto")}
                        width={760}
                        value=""
                        onChange={img =>
                          update({ gallery: [...p.gallery, img] })
                        }
                      />
                    )}
                  </>
                ) : k !== "partners" ? (
                  <>
                    <p
                      className="text-sm text-arena-text-sec"
                      id={`guide-${k}`}
                    >
                      {t(guides[k])}
                    </p>
                    <textarea
                      aria-describedby={`guide-${k}`}
                      aria-label={t(k)}
                      rows={3}
                      maxLength={
                        k === "roster" ? 2000 : k === "history" ? 3000 : 1200
                      }
                      value={p[k]}
                      onChange={e => update({ [k]: e.target.value })}
                    />
                  </>
                ) : null)}
            </div>
          );
        },
      )}
    </details>
  );
}
export function Sponsors({ p, update }: Props) {
  const t = useTranslations("teamPage");
  return (
    <details>
      <summary className="press">
        <Handshake size={18} />
        {t("sponsors")}
      </summary>
      {!p.sections.includes("partners") && <p>{t("hidden")}</p>}
      {p.partners.map((s, i) => {
        const change = (v: Partial<typeof s>) =>
          update({
            partners: p.partners.map((x, j) => (i === j ? { ...x, ...v } : x)),
          });
        return (
          <fieldset key={i}>
            {(["name", "role", "url", "offer"] as const).map(f => (
              <label key={f}>
                {t(f)}
                <input
                  value={s[f]}
                  maxLength={f === "url" ? 500 : 90}
                  onChange={e => change({ [f]: e.target.value })}
                />
              </label>
            ))}
            <label>
              {t("position")}
              <select
                value={s.position}
                onChange={e =>
                  change({ position: e.target.value as typeof s.position })
                }
              >
                {placements.map(pos => (
                  <option
                    key={pos}
                    value={pos}
                    disabled={
                      pos !== "partner" &&
                      p.partners.some((o, j) => j !== i && o.position === pos)
                    }
                  >
                    {t(pos)}
                  </option>
                ))}
              </select>
            </label>
            <Media
              label={t("logo")}
              value={s.logo}
              width={200}
              onChange={logo => change({ logo })}
            />
            <button
              className="press"
              onClick={() =>
                update({ partners: p.partners.filter((_, j) => i !== j) })
              }
            >
              {t("remove")}
            </button>
          </fieldset>
        );
      })}
      {p.partners.length < 30 && (
        <button
          className="press"
          onClick={() =>
            update({
              partners: [
                ...p.partners,
                {
                  name: "",
                  url: "",
                  offer: "",
                  role: "",
                  position: "partner",
                  logo: "",
                },
              ],
            })
          }
        >
          {t("addSponsor")}
        </button>
      )}
      <label>
        <input
          type="checkbox"
          checked={p.support}
          onChange={() => update({ support: !p.support })}
        />
        {t("support")}
      </label>
      {p.support && (
        <>
          <label>
            {t("campaign")}
            <input
              maxLength={90}
              value={p.campaign}
              onChange={e => update({ campaign: e.target.value })}
            />
          </label>
          <label>
            {t("benefit")}
            <textarea
              maxLength={260}
              value={p.benefit}
              onChange={e => update({ benefit: e.target.value })}
            />
          </label>
          {(["goal", "raised"] as const).map(f => (
            <label key={f}>
              {t(f)}
              <input
                type="number"
                min={0}
                step=".01"
                value={p[f] || ""}
                onChange={e => update({ [f]: Number(e.target.value) })}
              />
            </label>
          ))}
        </>
      )}
    </details>
  );
}

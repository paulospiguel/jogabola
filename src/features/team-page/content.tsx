"use client";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { OptionPicker } from "@/components/arena/option-picker";
import { Switch } from "@/components/ui/switch";
import { icons } from "./blocks";
import styles from "./editor.module.css";
import { Media } from "./media";
import { localDate, type PageData, placements, sections } from "./model";
import { entries } from "./presentation";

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
type Key = (typeof sections)[number];

export function SectionsPanel({
  p,
  update,
  events,
  onFocus,
  onSupport,
}: Props & {
  events: EventOption[];
  onFocus: (key: Key) => void;
  onSupport: () => void;
}) {
  const t = useTranslations("teamPage");
  const [open, setOpen] = useState<Key | null>(null);
  const order = [
    ...p.sections,
    ...sections.filter(k => !p.sections.includes(k)),
  ];
  const move = (index: number, delta: number) => {
    const next = [...p.sections];
    next.splice(index + delta, 0, ...next.splice(index, 1));
    update({ sections: next });
  };
  const summary = (k: Key) => {
    if (k === "agenda") return t("countGames", { count: p.agenda.length });
    if (k === "gallery") return t("countPhotos", { count: p.gallery.length });
    if (k === "partners")
      return t("countPartners", {
        count: p.partners.filter(s => s.name).length,
      });
    return t("countLines", { count: entries(p[k]).length });
  };
  return (
    <div className={styles.stack}>
      <p className={styles.hint}>{t("sectionsHint")}</p>
      {order.map(k => {
        const index = p.sections.indexOf(k);
        const enabled = index >= 0;
        const expanded = enabled && open === k;
        const Icon = icons[k];
        return (
          <div key={k} className={styles.card} data-on={enabled}>
            <div className={styles.cardHead}>
              <Switch
                checked={enabled}
                aria-label={t(k)}
                onCheckedChange={on => {
                  update({
                    sections: on
                      ? [...p.sections, k]
                      : p.sections.filter(s => s !== k),
                  });
                  if (on) {
                    setOpen(k);
                    onFocus(k);
                  } else if (open === k) setOpen(null);
                }}
              />
              <button
                type="button"
                className={styles.cardTitle}
                aria-expanded={expanded}
                disabled={!enabled}
                onClick={() => {
                  setOpen(expanded ? null : k);
                  if (!expanded) onFocus(k);
                }}
              >
                <Icon size={18} aria-hidden />
                <span>
                  <b>{t(k)}</b>
                  <small>{enabled ? summary(k) : t("off")}</small>
                </span>
                <ChevronDown size={18} aria-hidden data-chevron />
              </button>
              {enabled &&
                ([-1, 1] as const).map(delta => (
                  <button
                    key={delta}
                    type="button"
                    className={styles.iconButton}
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
            {expanded && (
              <div className={styles.cardBody}>
                {k === "agenda" ? (
                  <Agenda p={p} update={update} events={events} />
                ) : k === "gallery" ? (
                  <>
                    <div className={styles.gallery}>
                      {p.gallery.map((img, i) => (
                        <Media
                          key={`${i}-${img.length}`}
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
                    </div>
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
                ) : k === "partners" ? (
                  <button
                    type="button"
                    className={styles.link}
                    onClick={onSupport}
                  >
                    {t("editInSupport")}
                    <ExternalLink size={15} aria-hidden />
                  </button>
                ) : (
                  <>
                    <p className={styles.hint} id={`guide-${k}`}>
                      {t(guides[k])}
                    </p>
                    <textarea
                      aria-describedby={`guide-${k}`}
                      aria-label={t(k)}
                      rows={5}
                      maxLength={
                        k === "roster" ? 2000 : k === "history" ? 3000 : 1200
                      }
                      value={p[k]}
                      onChange={e => update({ [k]: e.target.value })}
                    />
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
      <p className={styles.hint}>{t("privacy")}</p>
    </div>
  );
}

function Agenda({ p, update, events }: Props & { events: EventOption[] }) {
  const t = useTranslations("teamPage");
  return (
    <>
      {p.agenda.map((item, i) => (
        <fieldset key={i} className={styles.row}>
          <label>
            {t("game")}
            <input
              maxLength={90}
              value={item.title}
              onChange={e =>
                update({
                  agenda: p.agenda.map((g, j) =>
                    i === j ? { ...g, title: e.target.value } : g,
                  ),
                })
              }
            />
          </label>
          <div className={styles.pair}>
            <label>
              {t("date")}
              <input
                type="datetime-local"
                value={item.date}
                onChange={e =>
                  update({
                    agenda: p.agenda.map((g, j) =>
                      i === j ? { ...g, date: e.target.value } : g,
                    ),
                  })
                }
              />
            </label>
            <label>
              {t("place")}
              <input
                maxLength={90}
                value={item.place}
                onChange={e =>
                  update({
                    agenda: p.agenda.map((g, j) =>
                      i === j ? { ...g, place: e.target.value } : g,
                    ),
                  })
                }
              />
            </label>
          </div>
          <button
            type="button"
            className={styles.danger}
            onClick={() =>
              update({ agenda: p.agenda.filter((_, j) => i !== j) })
            }
          >
            <Trash2 size={15} aria-hidden />
            {t("remove")}
          </button>
        </fieldset>
      ))}
      {p.agenda.length < 30 && (
        <div className={styles.actionsRow}>
          <button
            type="button"
            className={styles.add}
            onClick={() =>
              update({
                agenda: [...p.agenda, { title: "", place: "", date: "" }],
              })
            }
          >
            <Plus size={16} aria-hidden />
            {t("addGame")}
          </button>
          {!!events.length && (
            <OptionPicker
              aria-label={t("import")}
              title={t("import")}
              placeholder={t("import")}
              value=""
              onValueChange={next => {
                const event = events[Number(next)];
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
              options={events.map((event, j) => ({
                value: String(j),
                label: `${event.title} · ${localDate(event.date)}`,
              }))}
            />
          )}
        </div>
      )}
    </>
  );
}

export function SupportPanel({ p, update }: Props) {
  const t = useTranslations("teamPage");
  return (
    <div className={styles.stack}>
      <p className={styles.hint}>{t("supportHint")}</p>
      {!p.sections.includes("partners") && (
        <p className={styles.notice}>{t("hidden")}</p>
      )}
      {p.partners.map((s, i) => {
        const change = (v: Partial<typeof s>) =>
          update({
            partners: p.partners.map((x, j) => (i === j ? { ...x, ...v } : x)),
          });
        return (
          <fieldset key={i} className={styles.row}>
            <legend>{s.name || `${t("partner")} ${i + 1}`}</legend>
            <label>
              {t("name")}
              <input
                value={s.name}
                maxLength={90}
                onChange={e => change({ name: e.target.value })}
              />
            </label>
            <div className={styles.pair}>
              <label>
                {t("role")}
                <input
                  value={s.role}
                  maxLength={90}
                  onChange={e => change({ role: e.target.value })}
                />
              </label>
              <label>
                {t("offer")}
                <input
                  value={s.offer}
                  maxLength={90}
                  onChange={e => change({ offer: e.target.value })}
                />
              </label>
            </div>
            <label>
              {t("url")}
              <input
                value={s.url}
                maxLength={500}
                placeholder="https://"
                onChange={e => change({ url: e.target.value })}
              />
            </label>
            <label htmlFor={`team-partner-position-${i}`}>
              {t("position")}
              <OptionPicker
                id={`team-partner-position-${i}`}
                value={s.position}
                title={t("position")}
                onValueChange={next =>
                  change({ position: next as typeof s.position })
                }
                options={placements.map(pos => ({
                  value: pos,
                  label: t(pos),
                  disabled:
                    pos !== "partner" &&
                    p.partners.some((o, j) => j !== i && o.position === pos),
                }))}
              />
            </label>
            <Media
              label={t("logo")}
              value={s.logo}
              width={200}
              onChange={logo => change({ logo })}
            />
            <button
              type="button"
              className={styles.danger}
              onClick={() =>
                update({ partners: p.partners.filter((_, j) => i !== j) })
              }
            >
              <Trash2 size={15} aria-hidden />
              {t("remove")}
            </button>
          </fieldset>
        );
      })}
      {p.partners.length < 30 && (
        <button
          type="button"
          className={styles.add}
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
          <Plus size={16} aria-hidden />
          {t("addSponsor")}
        </button>
      )}
      <div className={styles.card} data-on={p.support}>
        <div className={styles.cardHead}>
          <Switch
            checked={p.support}
            aria-label={t("support")}
            onCheckedChange={support => update({ support })}
          />
          <span className={styles.cardTitle}>
            <span>
              <b>{t("support")}</b>
              <small>{t("supportCampaignHint")}</small>
            </span>
          </span>
        </div>
        {p.support && (
          <div className={styles.cardBody}>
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
                rows={3}
                maxLength={260}
                value={p.benefit}
                onChange={e => update({ benefit: e.target.value })}
              />
            </label>
            <div className={styles.pair}>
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
            </div>
            <p className={styles.hint}>{t("emailHint")}</p>
          </div>
        )}
      </div>
    </div>
  );
}

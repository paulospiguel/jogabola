"use client";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import s from "./editor.module.css";
import {
  collars,
  defaultKit,
  type Kit,
  type PageData,
  patterns,
  sleeves,
} from "./model";
import { Fabric, Shirt } from "./shirt";

export function KitEditor({
  page,
  update,
}: {
  page: PageData;
  update: (changes: Partial<PageData>) => void;
}) {
  const t = useTranslations("teamPage");
  const kit = page.kit ?? defaultKit;
  const colors = page.colors[page.theme];
  const change = (patch: Partial<Kit>) => update({ kit: { ...kit, ...patch } });
  return (
    <div className={s.builder}>
      <div className={s.sample}>
        <Shirt page={page} colors={colors} />
      </div>
      <fieldset>
        <legend>{t("sleeves")}</legend>
        <div className={s.choices}>
          {sleeves.map(value => (
            <button
              type="button"
              className="press"
              key={value}
              aria-pressed={kit.sleeves === value}
              onClick={() => change({ sleeves: value })}
            >
              {t(value)}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t("collar")}</legend>
        <div className={s.choices}>
          {collars.map(value => (
            <button
              type="button"
              className="press"
              key={value}
              aria-pressed={kit.collar === value}
              onClick={() => change({ collar: value })}
            >
              {t(value)}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t("pattern")}</legend>
        <div className={s.swatches}>
          {patterns.map(pattern => (
            <button
              type="button"
              key={pattern}
              className="press"
              aria-pressed={page.pattern === pattern}
              onClick={() => update({ pattern })}
            >
              <svg aria-hidden="true" viewBox="72 62 176 176">
                <Fabric pattern={pattern} colors={colors} />
              </svg>
              <span>{t(pattern)}</span>
              {page.pattern === pattern && <Check size={15} aria-hidden />}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t("details")}</legend>
        {(
          ["contrastSleeves", "shoulderStripes", "sidePanels", "cuffs"] as const
        ).map(key => (
          <label key={key}>
            <input
              type="checkbox"
              checked={kit[key]}
              onChange={e => change({ [key]: e.target.checked })}
            />
            {t(key)}
          </label>
        ))}
      </fieldset>
    </div>
  );
}

import { type Dispatch, type SetStateAction, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import type { Look } from "./Avatar";

export function Editor({
  look,
  setLook,
  showBack,
}: {
  look: Look;
  setLook: Dispatch<SetStateAction<Look>>;
  showBack: () => void;
}) {
  const t = useTranslations("Factory");
  const [badgeError, setBadgeError] = useState(false);
  const badgeRequest = useRef(0);
  const badgeInput = useRef<HTMLInputElement>(null);
  const update = <Key extends keyof Look>(key: Key, value: Look[Key]) =>
    setLook(previous => ({ ...previous, [key]: value }));

  async function importBadge(file: File | undefined) {
    const request = ++badgeRequest.current;
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 2_000_000
    ) {
      setBadgeError(true);
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (request === badgeRequest.current) {
        if (image.width > 2048 || image.height > 2048)
          throw new Error("Badge too large");
        update("badge", image);
        setBadgeError(false);
      }
    } catch {
      if (request === badgeRequest.current) setBadgeError(true);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return (
    <aside className="editor">
      <h2>{t("controls")}</h2>
      <fieldset>
        <legend>{t("kit")}</legend>
        <div className="colors">
          {(["jersey", "shorts", "socks", "trim"] as const).map(key => (
            <label key={key}>
              {t(key)}
              <input
                className="press"
                type="color"
                value={look[key]}
                onChange={event => update(key, event.target.value)}
              />
            </label>
          ))}
        </div>
        <div className="text-fields">
          <label>
            {t("name")}
            <input
              type="text"
              maxLength={16}
              value={look.name}
              onChange={event => update("name", event.target.value)}
            />
          </label>
          <label>
            {t("number")}
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{0,2}"
              maxLength={2}
              value={look.number}
              onChange={event =>
                update("number", event.target.value.replace(/\D/g, ""))
              }
            />
          </label>
        </div>
        <button type="button" className="hint press" onClick={showBack}>
          {t("rearHint")}
        </button>
        <label>
          {t("badge")}
          <input
            ref={badgeInput}
            className="press"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={event => void importBadge(event.target.files?.[0])}
          />
        </label>
        {badgeError && (
          <p className="error" role="alert">
            {t("invalidBadge")}
          </p>
        )}
        {look.badge && (
          <button
            className="press"
            onClick={() => {
              badgeRequest.current++;
              update("badge", null);
              setBadgeError(false);
              if (badgeInput.current) badgeInput.current.value = "";
            }}
          >
            {t("defaultBadge")}
          </button>
        )}
      </fieldset>
      <fieldset>
        <legend>{t("appearance")}</legend>
        <div className="appearance">
          <label className="inline">
            {t("skin")}
            <input
              className="press"
              type="color"
              value={look.skin}
              onChange={event => update("skin", event.target.value)}
            />
          </label>
          <label className="inline">
            {t("hair")}
            <input
              className="press"
              type="checkbox"
              checked={look.hair}
              onChange={event => update("hair", event.target.checked)}
            />
          </label>
        </div>
        {(["body", "jaw"] as const).map(key => (
          <label key={key}>
            <span className="range-label">
              {t(key)}
              <span aria-hidden="true">{Math.round(look[key] * 100)}%</span>
            </span>
            <input
              className="press"
              type="range"
              min="0"
              max="1"
              step=".01"
              value={look[key]}
              onChange={event => update(key, Number(event.target.value))}
            />
          </label>
        ))}
      </fieldset>
    </aside>
  );
}

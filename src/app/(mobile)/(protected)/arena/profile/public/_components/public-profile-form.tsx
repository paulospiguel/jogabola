"use client";

import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { savePublicProfile } from "@/actions/player-profile.actions";
import { Switch } from "@/components/ui/switch";
import type { PublicProfileSettingsInput } from "@/schemas/player-profile.schema";

const inputClass =
  "h-11 w-full rounded-xl border border-arena-border bg-arena-bg px-3 text-[14px] text-arena-text placeholder:text-arena-text-muted focus-visible:border-arena-primary focus-visible:outline-none";

const KNOWN_ERRORS = ["BIRTH_DATE_REQUIRED", "UNDERAGE", "HANDLE_TAKEN"];

interface Props {
  initial: PublicProfileSettingsInput;
  savedHandle: string | null;
}

export function PublicProfileForm({ initial, savedHandle }: Props) {
  const t = useTranslations("playerProfile");
  const router = useRouter();
  const id = useId();
  const [values, setValues] = useState(initial);
  const [savedHandleValue, setSavedHandleValue] = useState(savedHandle);
  const [savedEnabled, setSavedEnabled] = useState(initial.isPublic);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const set = <K extends keyof PublicProfileSettingsInput>(
    key: K,
    value: PublicProfileSettingsInput[K],
  ) => {
    setSaved(false);
    setValues(current => ({ ...current, [key]: value }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await savePublicProfile(values);
      if (result.success) {
        setSavedHandleValue(result.data.handle);
        setSavedEnabled(values.isPublic);
        setSaved(true);
        router.refresh();
        return;
      }
      const { code, fieldErrors } = result.error;
      if (fieldErrors?.handle) setError("INVALID_HANDLE");
      else if (fieldErrors?.instagram) setError("INVALID_INSTAGRAM");
      else setError(KNOWN_ERRORS.includes(code) ? code : "generic");
    });
  };

  const toggles = [
    ["isPublic", "publish"],
    ["openToTeams", "openToTeams"],
    ["showVerifiedHistory", "showHistory"],
  ] as const;

  return (
    <>
      <header className="flex flex-col gap-2">
        <Link
          href="/arena/profile"
          className="press flex min-h-11 w-fit items-center gap-1.5 font-bold text-[13px] text-arena-text-sec"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t("settings.back")}
        </Link>
        <h1 className="jb-title">{t("settings.title")}</h1>
        <p className="text-[14px] text-arena-text-sec">{t("settings.sub")}</p>
      </header>

      <form onSubmit={submit} className="jb-card flex flex-col gap-4 p-5">
        {toggles.map(([key, label]) => (
          <div key={key} className="flex items-center justify-between gap-4">
            <label htmlFor={`${id}-${key}`} className="min-w-0">
              <span className="block font-bold text-[14px] text-arena-text">
                {t(`settings.${label}`)}
              </span>
              {key === "isPublic" ? (
                <span className="text-[12px] text-arena-text-sec">
                  {t("settings.publishSub")}
                </span>
              ) : null}
            </label>
            <Switch
              id={`${id}-${key}`}
              checked={values[key]}
              onCheckedChange={checked => set(key, checked)}
            />
          </div>
        ))}

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-handle`} className="jb-kicker mb-0!">
            {t("settings.handle")}
          </label>
          <span className="flex items-center gap-2">
            <span className="text-[14px] text-arena-text-muted">/j/</span>
            <input
              id={`${id}-handle`}
              className={inputClass}
              value={values.handle}
              onChange={e => set("handle", e.target.value.toLowerCase())}
              autoCapitalize="none"
              spellCheck={false}
              maxLength={30}
              required
            />
          </span>
          <span className="text-[12px] text-arena-text-muted">
            {t("settings.handleHint")}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-city`} className="jb-kicker mb-0!">
            {t("settings.city")}
          </label>
          <input
            id={`${id}-city`}
            className={inputClass}
            value={values.city}
            onChange={e => set("city", e.target.value)}
            maxLength={60}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-instagram`} className="jb-kicker mb-0!">
            {t("settings.instagram")}
          </label>
          <input
            id={`${id}-instagram`}
            className={inputClass}
            value={values.instagram}
            onChange={e => set("instagram", e.target.value)}
            placeholder="@"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={100}
          />
        </div>

        {error ? (
          <p role="alert" className="text-[13px] text-arena-danger">
            {t(`errors.${error}`)}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={isPending}
            className="press h-11 rounded-xl bg-arena-primary px-6 font-black text-[13px] text-arena-bg disabled:opacity-60"
          >
            {isPending ? t("settings.saving") : t("settings.save")}
          </button>
          {savedEnabled && savedHandleValue ? (
            <Link
              href={`/j/${savedHandleValue}`}
              className="press flex h-11 items-center gap-2 rounded-xl border border-arena-border px-4 font-bold text-[13px] text-arena-text"
            >
              <ExternalLink aria-hidden="true" className="size-4" />
              {t("settings.view")}
            </Link>
          ) : null}
          <span aria-live="polite" className="text-[13px] text-arena-primary">
            {saved ? t("settings.saved") : null}
          </span>
        </div>
      </form>

      <nav className="jb-card flex flex-col gap-2 p-5">
        <span className="jb-kicker">{t("settings.completeTitle")}</span>
        <Link
          href="/arena/profile/self-assessment"
          className="press flex min-h-11 items-center font-bold text-[14px] text-arena-primary"
        >
          {t("settings.completeRating")}
        </Link>
        <Link
          href="/arena/profile"
          className="press flex min-h-11 items-center font-bold text-[14px] text-arena-primary"
        >
          {t("settings.completeDetails")}
        </Link>
      </nav>
    </>
  );
}

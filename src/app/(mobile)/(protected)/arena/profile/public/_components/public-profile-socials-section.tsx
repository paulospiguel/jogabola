"use client";

import { AtSign, Globe, Instagram, Music2, Youtube } from "lucide-react";
import { useTranslations } from "next-intl";

const inputClass =
  "h-11 w-full rounded-xl border border-arena-border bg-arena-bg px-3 text-[14px] text-arena-text placeholder:text-arena-text-muted focus-visible:border-arena-primary focus-visible:outline-none";

export interface SocialFieldsState {
  instagram: string;
  tiktok: string;
  youtube: string;
  x: string;
  website: string;
}

interface PublicProfileSocialsSectionProps {
  idPrefix: string;
  values: SocialFieldsState;
  onChange: <K extends keyof SocialFieldsState>(
    key: K,
    value: SocialFieldsState[K],
  ) => void;
}

export function PublicProfileSocialsSection({
  idPrefix,
  values,
  onChange,
}: PublicProfileSocialsSectionProps) {
  const t = useTranslations("playerProfile.settings");

  const fields = [
    {
      key: "instagram" as const,
      label: t("instagram"),
      placeholder: "@teuperfil",
      icon: Instagram,
      maxLength: 100,
    },
    {
      key: "tiktok" as const,
      label: t("tiktok"),
      placeholder: "@teuperfil",
      icon: Music2,
      maxLength: 100,
    },
    {
      key: "youtube" as const,
      label: t("youtube"),
      placeholder: "@teucanal",
      icon: Youtube,
      maxLength: 100,
    },
    {
      key: "x" as const,
      label: t("x"),
      placeholder: "@teuperfil",
      icon: AtSign,
      maxLength: 100,
    },
    {
      key: "website" as const,
      label: t("website"),
      placeholder: "https://...",
      icon: Globe,
      maxLength: 200,
    },
  ];

  return (
    <div className="flex flex-col gap-3 border-t border-arena-border/60 pt-4">
      <div>
        <h2 className="jb-kicker mb-0.5!">{t("socialsTitle")}</h2>
        <p className="text-xs text-arena-text-muted">{t("socialsSub")}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map(({ key, label, placeholder, icon: Icon, maxLength }) => (
          <div
            key={key}
            className={
              key === "website"
                ? "flex flex-col gap-1.5 sm:col-span-2"
                : "flex flex-col gap-1.5"
            }
          >
            <label
              htmlFor={`${idPrefix}-${key}`}
              className="flex items-center gap-1.5 text-xs font-bold text-arena-text-sec"
            >
              <Icon
                className="size-3.5 text-arena-text-muted"
                aria-hidden="true"
              />
              {label}
            </label>
            <input
              id={`${idPrefix}-${key}`}
              className={inputClass}
              value={values[key]}
              onChange={e => onChange(key, e.target.value)}
              placeholder={placeholder}
              autoCapitalize="none"
              spellCheck={false}
              maxLength={maxLength}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

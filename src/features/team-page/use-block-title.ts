"use client";
import { useTranslations } from "next-intl";
import type { LandingKey } from "./presentation";

export type Kind = "agenda" | "roster" | LandingKey;

export function useBlockTitle() {
  const t = useTranslations("teamPage");
  return (kind: Kind) => (kind === "agenda" ? t("calendar") : t(kind));
}

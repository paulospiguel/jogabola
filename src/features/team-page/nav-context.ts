"use client";
import { createContext, type RefObject, useContext } from "react";
import type { View } from "./model";

interface SiteNav {
  preview: boolean;
  slug: string;
  view: View;
  root: RefObject<HTMLDivElement | null>;
  go: (view: View) => void;
}

const Ctx = createContext<SiteNav | null>(null);
export const SiteNavProvider = Ctx.Provider;

export function useSiteNav() {
  const value = useContext(Ctx);
  if (!value) throw new Error("SiteNavProvider is missing");
  return value;
}

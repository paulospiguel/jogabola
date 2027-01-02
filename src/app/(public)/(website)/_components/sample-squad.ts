import { useTranslations } from "next-intl";

/** Positions in the sample squad that have not replied yet. */
const SILENT = new Set([1, 9]);

export const SQUAD_SIZE = 10;
export const CONFIRMED = SQUAD_SIZE - SILENT.size;

export function initials(name: string) {
  return name
    .split(" ")
    .map(word => word[0])
    .join("");
}

/** The fictional Thursday squad, shared by every example on the page. */
export function useSampleSquad() {
  const t = useTranslations("insideGame");
  return (t.raw("players") as string[]).map((name, index) => ({
    name,
    initials: initials(name),
    firstName: name.split(" ")[0],
    confirmed: !SILENT.has(index),
  }));
}

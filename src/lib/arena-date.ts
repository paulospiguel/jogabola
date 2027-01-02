interface ArenaDateOptions {
  style?: "short" | "long";
  showTime?: boolean;
  /** Adds the year to the short style, for dates outside the current season. */
  showYear?: boolean;
  timeZone?: string;
}

function regionalLocale(locale: string) {
  if (locale === "pt") return "pt-PT";
  if (locale === "en") return "en-GB";
  return locale;
}

export function arenaDateParts(date: Date, locale: string, timeZone?: string) {
  const resolvedLocale = regionalLocale(locale);
  const formatPart = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(resolvedLocale, { ...options, timeZone })
      .format(date)
      .replaceAll(".", "")
      .toLocaleUpperCase(resolvedLocale);
  const weekday = formatPart({ weekday: "short" }).slice(0, 3);
  const day = formatPart({ day: "numeric" });
  const month = formatPart({ month: "short" });

  return { label: `${weekday} ${day} ${month}`, weekday, day };
}

export function formatArenaTime(
  value: Date | string,
  locale: string,
  timeZone?: string,
) {
  return new Intl.DateTimeFormat(regionalLocale(locale), {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(new Date(value));
}

export function formatArenaDate(
  value: Date | string,
  locale: string,
  {
    style = "short",
    showTime = true,
    showYear = false,
    timeZone,
  }: ArenaDateOptions = {},
) {
  const date = new Date(value);
  const label =
    style === "long"
      ? new Intl.DateTimeFormat(regionalLocale(locale), {
          dateStyle: "full",
          timeZone,
        }).format(date)
      : arenaDateParts(date, locale, timeZone).label +
        (showYear
          ? ` ${new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone }).format(date)}`
          : "");

  return showTime
    ? `${label} · ${formatArenaTime(date, locale, timeZone)}`
    : label;
}

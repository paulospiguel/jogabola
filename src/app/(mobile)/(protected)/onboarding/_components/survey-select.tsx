import { ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { COUNTRIES } from "@/constants/countries";
import { situations } from "@/lib/onboarding";
import { ChoiceMark, ChoiceSheet } from "./choice-sheet";

interface SelectProps {
  country?: boolean;
  value: string;
  onSelect: (value: string) => void;
}
function simplify(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
}
export function SurveySelect({
  country = false,
  value,
  onSelect,
}: SelectProps) {
  const t = useTranslations("entry");
  const site = useTranslations();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [query, search] = useState("");
  const label = country ? t("country") : t("situation");
  const list = useMemo(() => {
    if (!country)
      return situations.captain.map(code => ({ code, label: t(code) }));
    const names = new Intl.DisplayNames([locale], { type: "region" });
    return COUNTRIES.map(c => ({
      code: c.value.toLowerCase(),
      label: names.of(c.value) ?? c.value,
    })).sort((a, b) => a.label.localeCompare(b.label, locale));
  }, [country, locale, t]);
  const choices = [
    {
      code: "",
      label: country
        ? site("onboarding.survey.nationalityUndefined")
        : t("none"),
    },
    ...list,
  ].filter(item => simplify(item.label).includes(simplify(query)));
  return (
    <Sheet
      open={open}
      onOpenChange={v => {
        setOpen(v);
        search("");
      }}
    >
      <SheetTrigger type="button" className="press journey-select">
        <span>
          {label}
          <small>{site("onboarding.survey.nationalityOptional")}</small>
        </span>
        <span>
          {list.find(c => c.code === value)?.label ?? t("select")}
          <ChevronDown size={19} aria-hidden />
        </span>
      </SheetTrigger>
      <ChoiceSheet title={label}>
        {country && (
          <input
            type="search"
            className="journey-search"
            aria-label={site("common.search")}
            placeholder={site("common.search")}
            value={query}
            onChange={event => search(event.target.value)}
          />
        )}
        <div className="journey-list">
          {choices.map(item => (
            <button
              type="button"
              key={item.code}
              className="press"
              aria-pressed={value === item.code}
              onClick={() => {
                onSelect(item.code);
                setOpen(false);
                search("");
              }}
            >
              {item.label}
              <ChoiceMark checked={value === item.code} />
            </button>
          ))}
          {!choices.length && <output>{t("noResults")}</output>}
        </div>
      </ChoiceSheet>
    </Sheet>
  );
}

import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId } from "react";

interface SquadSearchBarProps {
  onSearchChange: (value: string) => void;
  placeholder: string;
  search: string;
}

export function SquadSearchBar({
  onSearchChange,
  placeholder,
  search,
}: SquadSearchBarProps) {
  const t = useTranslations("arenaSquad");
  const inputId = useId();
  return (
    <div className="shrink-0">
      <label htmlFor={inputId} className="sr-only">
        {placeholder}
      </label>
      <div className="flex min-h-11 items-center gap-2.5 rounded-arena-control border border-arena-border bg-arena-bg/75 px-3.5 transition-colors focus-within:border-arena-primary/50">
        <Search
          size={15}
          className="shrink-0 text-arena-text-muted"
          strokeWidth={1.7}
          aria-hidden="true"
        />
        <input
          id={inputId}
          aria-label={placeholder}
          value={search}
          onChange={event => onSearchChange(event.target.value)}
          placeholder={placeholder}
          className="flex-1 border-none bg-transparent p-0 text-arena-body text-arena-text shadow-none placeholder:text-arena-text-muted focus-visible:ring-0 outline-none"
        />
        {search && (
          <button
            onClick={() => onSearchChange("")}
            type="button"
            className="-mr-2 flex min-h-11 min-w-11 items-center justify-center text-arena-text-muted transition-colors hover:text-arena-text active:scale-[0.97]"
            aria-label={t("search.clearSearch")}
          >
            <X size={13} strokeWidth={2} />
          </button>
        )}
      </div>
    </div>
  );
}

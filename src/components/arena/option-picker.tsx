"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { forwardRef, type ReactNode, useId, useRef, useState } from "react";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** Shows a search box when the list is longer than this. */
const SEARCH_THRESHOLD = 10;

export interface PickerOption {
  value: string;
  label: string;
  description?: string;
  /** ISO country code; renders a flag before the label. */
  flag?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface OptionPickerProps {
  id?: string;
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly PickerOption[];
  /** Window title. Falls back to the aria-label or placeholder. */
  title?: string;
  placeholder?: string;
  /** Adds a selectable option with the empty value at the top. */
  emptyOptionLabel?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-labelledby"?: string;
}

const TRIGGER_CLASS =
  "press flex h-11 w-full min-w-0 max-w-full items-center justify-between gap-2 rounded-[10px] border border-arena-border bg-arena-surface-el px-3.5 text-left text-sm font-semibold text-arena-text outline-none transition-colors hover:border-arena-text-muted/60 focus-visible:border-arena-primary focus-visible:ring-2 focus-visible:ring-arena-primary/25 aria-[invalid=true]:border-arena-danger disabled:cursor-not-allowed disabled:opacity-55";

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/**
 * The site's language-window pattern for any single choice: a button that opens
 * a window with the options as cards. Submits through a hidden input when it
 * has a `name`, so plain forms keep working.
 */
export const OptionPicker = forwardRef<HTMLButtonElement, OptionPickerProps>(
  function OptionPicker(
    {
      id,
      name,
      value,
      onValueChange,
      options,
      title,
      placeholder,
      emptyOptionLabel,
      disabled,
      invalid,
      className,
      "aria-label": ariaLabel,
      "aria-describedby": describedBy,
      "aria-labelledby": labelledBy,
    },
    ref,
  ) {
    const t = useTranslations("optionPicker");
    const titleId = useId();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const selected = useRef<HTMLButtonElement>(null);
    const search = useRef<HTMLInputElement>(null);

    const all: readonly PickerOption[] =
      emptyOptionLabel !== undefined
        ? [{ value: "", label: emptyOptionLabel }, ...options]
        : options;
    const current = all.find(option => option.value === value);
    const searchable = all.length > SEARCH_THRESHOLD;
    const needle = normalize(query.trim());
    const visible = needle
      ? all.filter(option =>
          normalize(`${option.label} ${option.description ?? ""}`).includes(
            needle,
          ),
        )
      : all;
    const heading = title ?? ariaLabel ?? placeholder ?? t("choose");

    return (
      <Dialog
        open={open}
        onOpenChange={next => {
          setOpen(next);
          if (!next) setQuery("");
        }}
      >
        {name ? <input type="hidden" name={name} value={value} /> : null}
        <DialogTrigger asChild>
          <button
            ref={ref}
            id={id}
            type="button"
            disabled={disabled}
            aria-haspopup="dialog"
            aria-label={ariaLabel}
            aria-labelledby={labelledBy}
            aria-describedby={describedBy}
            aria-invalid={invalid ? true : undefined}
            className={cn(
              TRIGGER_CLASS,
              !current?.value && "font-normal text-arena-text-muted",
              className,
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {current?.flag ? (
                <NationalityFlag
                  nationality={current.flag}
                  size={20}
                  className="shrink-0"
                />
              ) : null}
              {current?.value ? current.icon : null}
              <span className="truncate">
                {current && (current.value || !placeholder)
                  ? current.label
                  : (placeholder ?? "")}
              </span>
            </span>
            <ChevronDown
              className="size-4 shrink-0 text-arena-text-muted"
              strokeWidth={2.2}
              aria-hidden="true"
            />
          </button>
        </DialogTrigger>
        <DialogContent
          overlayClassName="bg-black/55 backdrop-blur-sm"
          aria-labelledby={titleId}
          className="max-h-[calc(100dvh-2rem)] max-w-[min(92vw,440px)] grid-rows-[auto_auto_minmax(0,1fr)] overflow-hidden rounded-3xl border border-arena-border bg-arena-surface p-5 text-arena-text shadow-2xl sm:p-6"
          onOpenAutoFocus={event => {
            event.preventDefault();
            // Fine pointer: type to search straight away. Touch: skip the
            // keyboard and land on the selected card.
            const typing =
              searchable && window.matchMedia("(pointer: fine)").matches;
            (typing
              ? search.current
              : (selected.current ?? search.current)
            )?.focus();
          }}
        >
          <DialogTitle
            id={titleId}
            className="pr-10 font-sora text-lg font-extrabold tracking-tight text-arena-text"
          >
            {heading}
          </DialogTitle>
          <DialogDescription className="sr-only">{heading}</DialogDescription>
          {searchable ? (
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-arena-text-muted"
                aria-hidden="true"
              />
              <input
                ref={search}
                type="search"
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder={t("search")}
                aria-label={t("search")}
                className="h-11 w-full rounded-xl border border-arena-border bg-arena-bg pr-3 pl-10 text-base font-medium text-arena-text outline-none focus-visible:border-arena-primary focus-visible:ring-2 focus-visible:ring-arena-primary/25"
              />
            </div>
          ) : (
            <span />
          )}
          <div className="-mx-1 min-h-0 overflow-y-auto px-1 py-1">
            {visible.length === 0 ? (
              <p className="py-8 text-center text-sm text-arena-text-muted">
                {t("noResults")}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {visible.map(option => {
                  const isSelected = option.value === value;
                  return (
                    <button
                      key={option.value || "__empty__"}
                      ref={isSelected ? selected : undefined}
                      type="button"
                      disabled={option.disabled}
                      aria-pressed={isSelected}
                      onClick={() => {
                        onValueChange(option.value);
                        setOpen(false);
                      }}
                      className={cn(
                        "press flex min-h-14 w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arena-primary/70 disabled:cursor-not-allowed disabled:opacity-50",
                        isSelected
                          ? "border-arena-primary/60 bg-arena-primary/10 shadow-xs"
                          : "border-arena-border/80 bg-arena-bg/60 hover:border-arena-primary/40 hover:bg-arena-bg",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        {option.flag ? (
                          <NationalityFlag
                            nationality={option.flag}
                            size={26}
                            className="shrink-0"
                          />
                        ) : null}
                        {option.icon}
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-extrabold leading-snug text-arena-text">
                            {option.label}
                          </span>
                          {option.description ? (
                            <span className="block truncate text-xs font-medium text-arena-text-muted">
                              {option.description}
                            </span>
                          ) : null}
                        </span>
                      </span>
                      {isSelected ? (
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-arena-primary text-arena-on-primary">
                          <Check
                            className="size-3"
                            strokeWidth={3}
                            aria-hidden="true"
                          />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  },
);

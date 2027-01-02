"use client";

import { Check, ChevronDown, Plus, Tag, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  createTeamCategory,
  type TeamCategoryOption,
} from "@/actions/team-settings.actions";
import { Input } from "@/components/ui/input";
import { Loader } from "@/components/ui/loader";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { isDefaultTeamCategorySlug } from "@/lib/team-categories";
import { cn } from "@/lib/utils";

interface TeamCategoryMultiSelectProps {
  id?: string;
  categories: TeamCategoryOption[];
  selectedIds: number[];
  onChange: (nextIds: number[]) => void;
  onCategoryCreated?: (category: TeamCategoryOption) => void;
  disabled?: boolean;
  allowCreate?: boolean;
}

export function TeamCategoryMultiSelect({
  id,
  categories,
  selectedIds,
  onChange,
  onCategoryCreated,
  disabled = false,
  allowCreate = true,
}: TeamCategoryMultiSelectProps) {
  const t = useTranslations("teamSettings.categories");
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const selectedSet = new Set(selectedIds);
  const selectedCategories = categories.filter(cat => selectedSet.has(cat.id));

  const formatLabel = (category: TeamCategoryOption) =>
    isDefaultTeamCategorySlug(category.slug)
      ? t(`defaults.${category.slug}`)
      : category.name;

  const handleToggle = (categoryId: number) => {
    if (disabled) return;
    if (selectedSet.has(categoryId)) {
      onChange(selectedIds.filter(item => item !== categoryId));
    } else {
      onChange([...selectedIds, categoryId]);
    }
  };

  const handleRemove = (categoryId: number) => {
    if (disabled) return;
    onChange(selectedIds.filter(item => item !== categoryId));
  };

  const handleCreate = async () => {
    const trimmed = newName.trim();
    if (trimmed.length < 2 || creating || disabled) return;
    setCreating(true);
    setCreateError(null);

    const res = await createTeamCategory({ name: trimmed });
    setCreating(false);

    if (!res.success) {
      setCreateError(t("createError"));
      return;
    }

    onCategoryCreated?.(res.data);
    if (!selectedSet.has(res.data.id)) {
      onChange([...selectedIds, res.data.id]);
    }
    setNewName("");
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-expanded={open}
            className={cn(
              "press flex h-11 w-full items-center justify-between gap-2 rounded-arena-control border border-arena-border bg-arena-surface-el/50 px-3.5 py-2 text-left text-arena-body transition-colors",
              disabled
                ? "cursor-not-allowed opacity-60"
                : "hover:border-arena-primary/40 hover:bg-arena-surface-el",
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Tag
                size={15}
                className="shrink-0 text-arena-text-muted"
                aria-hidden="true"
              />
              <span
                className={cn(
                  "truncate",
                  selectedCategories.length > 0
                    ? "font-medium text-arena-text"
                    : "text-arena-text-muted",
                )}
              >
                {selectedCategories.length > 0
                  ? t("selectedCount", { count: selectedCategories.length })
                  : t("placeholder")}
              </span>
            </span>
            <ChevronDown
              size={16}
              className={cn(
                "shrink-0 text-arena-text-muted transition-transform",
                open && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          sideOffset={6}
          className="z-[10010] w-[var(--radix-popover-trigger-width)] min-w-[260px] rounded-arena-control border border-arena-border bg-arena-surface p-2 text-arena-text shadow-2xl"
        >
          <div className="max-h-52 space-y-1 overflow-y-auto pr-0.5">
            {categories.length === 0 ? (
              <p className="px-2.5 py-3 text-center text-arena-meta text-arena-text-muted">
                {t("empty")}
              </p>
            ) : (
              categories.map(category => {
                const checked = selectedSet.has(category.id);
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => handleToggle(category.id)}
                    className={cn(
                      "press flex min-h-11 w-full items-center justify-between gap-2 rounded-arena-control px-2.5 py-2 text-left text-arena-meta font-semibold transition-colors",
                      checked
                        ? "bg-arena-primary/12 text-arena-primary"
                        : "text-arena-text-sec hover:bg-arena-surface-el hover:text-arena-text",
                    )}
                  >
                    <span className="truncate">{formatLabel(category)}</span>
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-arena-badge border",
                        checked
                          ? "border-arena-primary bg-arena-primary text-arena-bg"
                          : "border-arena-border bg-arena-bg-sec",
                      )}
                    >
                      {checked && <Check size={11} strokeWidth={2} />}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {allowCreate && !disabled && (
            <div className="mt-2 border-t border-arena-border/70 pt-2">
              <div className="flex items-center gap-1.5">
                <Input
                  value={newName}
                  onChange={e => {
                    setNewName(e.target.value);
                    if (createError) setCreateError(null);
                  }}
                  onKeyDown={e => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      void handleCreate();
                    }
                  }}
                  placeholder={t("addPlaceholder")}
                  maxLength={40}
                  className="h-9 rounded-arena-control border-arena-border bg-arena-bg-sec text-arena-meta text-arena-text placeholder:text-arena-text-muted"
                />
                <button
                  aria-busy={creating}
                  type="button"
                  onClick={() => void handleCreate()}
                  disabled={creating || newName.trim().length < 2}
                  aria-label={t("addAction")}
                  className={cn(
                    "press inline-flex h-11 shrink-0 items-center gap-1 rounded-arena-control px-2.5 text-arena-meta font-bold transition-colors",
                    newName.trim().length >= 2 && !creating
                      ? "bg-arena-primary text-arena-bg hover:bg-arena-primary/90"
                      : "cursor-not-allowed bg-arena-surface-el text-arena-text-muted",
                  )}
                >
                  {creating ? (
                    <Loader className="size-3.25" />
                  ) : (
                    <Plus size={13} strokeWidth={2} />
                  )}
                  {t("addAction")}
                </button>
              </div>
              {createError && (
                <p className="mt-1 px-1 text-arena-label text-arena-danger">
                  {createError}
                </p>
              )}
            </div>
          )}
        </PopoverContent>
      </Popover>

      {selectedCategories.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedCategories.map(category => (
            <span
              key={category.id}
              className="inline-flex items-center gap-1.5 rounded-arena-control border border-arena-primary/25 bg-arena-primary/10 px-2.5 py-1 text-arena-meta font-semibold text-arena-primary"
            >
              <span>{formatLabel(category)}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(category.id)}
                  aria-label={t("removeAria", { name: formatLabel(category) })}
                  className="rounded-arena-badge p-0.5 text-arena-primary/80 transition-colors hover:bg-arena-primary/20 hover:text-arena-primary"
                >
                  <X size={12} strokeWidth={2} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

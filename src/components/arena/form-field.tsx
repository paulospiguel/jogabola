"use client";

import { AlertCircle, type LucideIcon } from "lucide-react";
import { createContext, forwardRef, useContext, useId, useState } from "react";
import { Cta } from "@/components/arena/cta";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input, type InputProps } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea, type TextareaProps } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/**
 * Shared Arena control styling token string for any edge-case control
 * that cannot use `<ArenaInput>` / `<ArenaSelect>` directly.
 */
export const ARENA_CONTROL_CLASS =
  "h-11 w-full min-w-0 max-w-full rounded-arena-control border border-arena-border bg-arena-surface-el px-3.5 py-0 text-arena-body font-semibold leading-normal text-arena-text outline-none transition-colors placeholder:font-normal placeholder:text-arena-text-muted hover:border-arena-text-muted/60 focus-visible:border-arena-primary focus-visible:ring-2 focus-visible:ring-arena-primary/25 aria-[invalid=true]:border-arena-danger aria-[invalid=true]:focus-visible:ring-arena-danger/25 disabled:cursor-not-allowed disabled:opacity-55";

const EMPTY_SELECT_SENTINEL = "__arena_empty__";

interface ArenaFieldContextValue {
  id: string;
  invalid: boolean;
  describedBy?: string;
}

const ArenaFieldContext = createContext<ArenaFieldContextValue | null>(null);

export function useArenaFieldContext(): ArenaFieldContextValue | null {
  return useContext(ArenaFieldContext);
}

/** Builds accessible aria attributes linking a control to its error/hint. */
export function buildFieldAria(
  id: string,
  error?: string,
  hint?: React.ReactNode,
  extraDescribedBy?: string,
) {
  const ownId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const describedBy =
    [ownId, extraDescribedBy].filter(Boolean).join(" ") || undefined;
  return {
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": describedBy,
  };
}

export interface ArenaFieldProps {
  id?: string;
  label: string;
  optionalLabel?: string;
  error?: string;
  hint?: React.ReactNode;
  /** Additional element ID(s) appended to `aria-describedby`. */
  describedBy?: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Composes shadcn `Field`, `FieldLabel`, `FieldDescription`, and `FieldError`
 * with automatic `id` / `aria-invalid` / `aria-describedby` context wiring.
 */
export function ArenaField({
  id,
  label,
  optionalLabel,
  error,
  hint,
  describedBy,
  className,
  children,
}: ArenaFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const aria = buildFieldAria(fieldId, error, hint, describedBy);

  return (
    <ArenaFieldContext.Provider
      value={{
        id: fieldId,
        invalid: Boolean(error),
        describedBy: aria["aria-describedby"],
      }}
    >
      <Field
        data-invalid={error ? true : undefined}
        className={cn("min-w-0 max-w-full gap-1.5", className)}
      >
        <FieldLabel
          htmlFor={fieldId}
          className="mb-0 flex w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 px-0.5 text-arena-meta font-bold leading-snug text-arena-text-sec"
        >
          <span className="min-w-0 break-words">{label}</span>
          {optionalLabel && (
            <span className="shrink-0 text-arena-label font-medium text-arena-text-muted">
              {optionalLabel}
            </span>
          )}
        </FieldLabel>
        {children}
        {error ? (
          <FieldError
            id={`${fieldId}-error`}
            className="flex items-start gap-1.5 px-0.5 text-arena-meta font-semibold leading-snug text-arena-danger"
          >
            <AlertCircle
              size={13}
              strokeWidth={2.2}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 break-words">{error}</span>
          </FieldError>
        ) : hint ? (
          <FieldDescription
            id={`${fieldId}-hint`}
            className="px-0.5 text-arena-meta leading-snug break-words text-arena-text-muted"
          >
            {hint}
          </FieldDescription>
        ) : null}
      </Field>
    </ArenaFieldContext.Provider>
  );
}

export interface ArenaInputProps extends Omit<InputProps, "icon" | "isError"> {
  leadingIcon?: LucideIcon;
  /** Renders a native `<datalist>` bound to this shadcn `Input`. */
  suggestions?: readonly string[];
  isInvalid?: boolean;
}

/** Composes shadcn `Input` with `ArenaField` context wiring and optional datalist. */
export const ArenaInput = forwardRef<HTMLInputElement, ArenaInputProps>(
  function ArenaInput(
    {
      id,
      className,
      leadingIcon,
      suggestions,
      isInvalid,
      list,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) {
    const field = useArenaFieldContext();
    const fallbackId = useId();
    const resolvedId = id ?? field?.id;
    const resolvedInvalid = Boolean(
      ariaInvalid ?? (isInvalid || field?.invalid),
    );
    const resolvedDescribedBy = ariaDescribedBy ?? field?.describedBy;
    const hasSuggestions = Boolean(suggestions && suggestions.length > 0);
    const listId =
      list ?? (hasSuggestions ? `${resolvedId ?? fallbackId}-list` : undefined);

    return (
      <>
        <Input
          ref={ref}
          id={resolvedId}
          list={listId}
          icon={leadingIcon}
          isError={resolvedInvalid}
          aria-invalid={resolvedInvalid ? true : undefined}
          aria-describedby={resolvedDescribedBy}
          className={className}
          {...props}
        />
        {hasSuggestions && listId ? (
          <datalist id={listId}>
            {suggestions?.map(item => (
              <option key={item} value={item} />
            ))}
          </datalist>
        ) : null}
      </>
    );
  },
);

export interface ArenaSelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface ArenaSelectProps {
  id?: string;
  name?: string;
  value?: string;
  /** Initial value when the select is uncontrolled, e.g. in a `FormData` form. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  options: readonly ArenaSelectOption[];
  /** Shown when `value` is empty and no `emptyOptionLabel` is selectable. */
  placeholder?: string;
  /**
   * When provided, adds a selectable empty-value option at the top of the list
   * (mapped internally so Radix Select never receives an empty-string item value).
   */
  emptyOptionLabel?: string;
  disabled?: boolean;
  isInvalid?: boolean;
  className?: string;
  contentClassName?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
  "aria-label"?: string;
}

/**
 * Composes shadcn/Radix `Select` with `ArenaField` context wiring, Arena styling,
 * and safe empty-option handling.
 */
export const ArenaSelect = forwardRef<HTMLButtonElement, ArenaSelectProps>(
  function ArenaSelect(
    {
      id,
      name,
      value: controlledValue,
      defaultValue = "",
      onValueChange,
      options,
      placeholder,
      emptyOptionLabel,
      disabled,
      isInvalid,
      className,
      contentClassName,
      "aria-invalid": ariaInvalid,
      "aria-describedby": ariaDescribedBy,
      "aria-label": ariaLabel,
    },
    ref,
  ) {
    const field = useArenaFieldContext();
    const resolvedId = id ?? field?.id;
    const resolvedInvalid = Boolean(
      ariaInvalid ?? (isInvalid || field?.invalid),
    );
    const resolvedDescribedBy = ariaDescribedBy ?? field?.describedBy;

    const [ownValue, setOwnValue] = useState(defaultValue);
    const value = controlledValue ?? ownValue;
    const hasEmptyOption = emptyOptionLabel !== undefined;
    // An empty string keeps Radix controlled and shows the placeholder.
    const radixValue =
      value === "" && hasEmptyOption ? EMPTY_SELECT_SENTINEL : value;
    const selectedLabel =
      value === ""
        ? emptyOptionLabel
        : options.find(option => String(option.value) === value)?.label;

    const handleValueChange = (next: string) => {
      const nextValue = next === EMPTY_SELECT_SENTINEL ? "" : next;
      setOwnValue(nextValue);
      onValueChange?.(nextValue);
    };

    const isMutedEmpty = value === "";

    return (
      <Select
        value={radixValue}
        onValueChange={handleValueChange}
        disabled={disabled}
      >
        <SelectTrigger
          ref={ref}
          id={resolvedId}
          aria-label={ariaLabel}
          aria-invalid={resolvedInvalid ? true : undefined}
          aria-describedby={resolvedDescribedBy}
          className={cn(
            isMutedEmpty && "font-normal text-arena-text-muted",
            className,
          )}
        >
          <SelectValue placeholder={placeholder ?? emptyOptionLabel}>
            {selectedLabel}
          </SelectValue>
        </SelectTrigger>
        {/* Submits the real value: the empty-option sentinel stays internal. */}
        {name && (
          <input type="hidden" name={name} value={value} disabled={disabled} />
        )}
        <SelectContent className={contentClassName}>
          {hasEmptyOption && (
            <SelectItem value={EMPTY_SELECT_SENTINEL}>
              {emptyOptionLabel}
            </SelectItem>
          )}
          {options.map(option => (
            <SelectItem
              key={option.value}
              value={String(option.value)}
              disabled={option.disabled}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  },
);

export interface ArenaTextareaProps extends TextareaProps {
  isInvalid?: boolean;
}

/** Composes shadcn `Textarea` with `ArenaField` context wiring. */
export const ArenaTextarea = forwardRef<
  HTMLTextAreaElement,
  ArenaTextareaProps
>(function ArenaTextarea(
  {
    id,
    className,
    isInvalid,
    "aria-invalid": ariaInvalid,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  ref,
) {
  const field = useArenaFieldContext();
  const resolvedId = id ?? field?.id;
  const resolvedInvalid = Boolean(ariaInvalid ?? (isInvalid || field?.invalid));
  const resolvedDescribedBy = ariaDescribedBy ?? field?.describedBy;

  return (
    <Textarea
      ref={ref}
      id={resolvedId}
      aria-invalid={resolvedInvalid ? true : undefined}
      aria-describedby={resolvedDescribedBy}
      className={className}
      {...props}
    />
  );
});

/** Composes shadcn `Alert` for form-level error feedback. */
export function ArenaFormAlert({ message }: { message: string }) {
  if (!message) return null;
  return (
    <Alert
      variant="destructive"
      className="flex w-full min-w-0 max-w-full items-start gap-2 rounded-arena-control border-arena-danger/35 bg-arena-danger/10 px-3.5 py-2.5 text-arena-meta font-semibold text-arena-danger [&>svg]:static [&>svg]:mt-px [&>svg]:shrink-0 [&>svg]:text-arena-danger [&>svg~*]:pl-0"
    >
      <AlertCircle size={14} strokeWidth={2.2} aria-hidden="true" />
      <AlertDescription className="min-w-0 flex-1 break-words text-arena-meta font-semibold">
        {message}
      </AlertDescription>
    </Alert>
  );
}

export interface ArenaFormActionsProps {
  cancelLabel: string;
  submitLabel: string;
  submittingLabel?: string;
  isSubmitting?: boolean;
  submitDisabled?: boolean;
  onCancel: () => void;
  layout?: "page" | "sheet";
  className?: string;
}

export function ArenaFormActions({
  cancelLabel,
  submitLabel,
  submittingLabel,
  isSubmitting = false,
  submitDisabled = false,
  onCancel,
  layout = "page",
  className,
}: ArenaFormActionsProps) {
  const isSheet = layout === "sheet";
  return (
    <div
      className={cn(
        isSheet
          ? "flex gap-2 pt-1"
          : "sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 flex flex-col-reverse gap-2 border-t border-arena-border bg-arena-bg/95 py-3 backdrop-blur sm:flex-row sm:justify-end md:bottom-0",
        className,
      )}
    >
      <Cta
        variant="secondary"
        size="md"
        className={cn("btn-press", isSheet ? "flex-1" : "w-full sm:w-auto")}
        onClick={onCancel}
      >
        {cancelLabel}
      </Cta>
      <Cta
        type="submit"
        size="md"
        className={cn("btn-press", isSheet ? "flex-1" : "w-full sm:w-auto")}
        disabled={submitDisabled}
        loading={isSubmitting}
      >
        {isSubmitting && submittingLabel ? submittingLabel : submitLabel}
      </Cta>
    </div>
  );
}

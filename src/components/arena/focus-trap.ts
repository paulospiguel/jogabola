export function getWrappedFocusTarget<T>(
  elements: readonly T[],
  activeElement: T | null,
  backwards: boolean,
): T | null {
  if (elements.length === 0) return null;

  const activeIndex = activeElement ? elements.indexOf(activeElement) : -1;

  if (backwards && activeIndex <= 0) return elements.at(-1) ?? null;
  if (
    !backwards &&
    (activeIndex === -1 || activeIndex === elements.length - 1)
  ) {
    return elements[0] ?? null;
  }

  return null;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/**
 * Traps Tab/Shift+Tab and handles Escape for the topmost modal dialog,
 * focusing the dialog on open and restoring focus to the opener on close.
 */
export function attachDialogFocusTrap(options: {
  dialog: HTMLElement;
  onEscape?: () => void;
  canEscape?: () => boolean;
}): () => void {
  const { dialog, onEscape, canEscape } = options;
  const previouslyFocused =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

  dialog.focus({ preventScroll: true });

  function handleKeyDown(event: KeyboardEvent) {
    const openDialogs = document.querySelectorAll<HTMLElement>(
      '[role="dialog"][aria-modal="true"]',
    );
    if (openDialogs.item(openDialogs.length - 1) !== dialog) return;

    if (event.key === "Escape") {
      if (document.querySelector("[data-radix-popper-content-wrapper]")) {
        return;
      }
      if (canEscape && !canEscape()) return;
      event.preventDefault();
      onEscape?.();
      return;
    }

    if (event.key !== "Tab") return;

    const activeElement =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (activeElement?.closest("[data-radix-popper-content-wrapper]")) {
      return;
    }

    const focusableElements = Array.from(
      dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    ).filter(element => element.getClientRects().length > 0);

    if (focusableElements.length === 0) {
      event.preventDefault();
      dialog.focus({ preventScroll: true });
      return;
    }

    const target = getWrappedFocusTarget(
      focusableElements,
      activeElement,
      event.shiftKey,
    );
    if (!target) return;

    event.preventDefault();
    target.focus();
  }

  document.addEventListener("keydown", handleKeyDown);
  return () => {
    document.removeEventListener("keydown", handleKeyDown);
    if (previouslyFocused?.isConnected) {
      previouslyFocused.focus({ preventScroll: true });
    }
  };
}

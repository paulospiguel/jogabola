"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getWrappedFocusTarget } from "./focus-trap";
import { playSheetExit } from "./motion/field-motion";
import { useSheetDrag } from "./motion/use-sheet-drag";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function subscribeToPortalContainer() {
  return () => {};
}

interface BottomSheetProps {
  onClose: () => void;
  title?: string;
  fullScreenLabel?: string;
  /** Id of a heading inside the sheet, when the title bar is not used. */
  labelledBy?: string;
  noPad?: boolean;
  hideClose?: boolean;
  /** Allow long forms to scroll with the title in short landscape viewports. */
  scrollHeader?: boolean;
  closeOnOutsideClick?: boolean;
  /**
   * Element focused when the sheet opens (e.g. the first form field).
   * Without it the dialog container takes focus. Either way, focus returns
   * to the element that opened the sheet when it closes.
   */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

export function BottomSheet({
  onClose,
  title,
  fullScreenLabel,
  labelledBy,
  noPad,
  hideClose,
  scrollHeader,
  closeOnOutsideClick = true,
  initialFocusRef,
  children,
}: BottomSheetProps) {
  const t = useTranslations("common");
  const titleId = useId();
  const portalContainer = useSyncExternalStore(
    subscribeToPortalContainer,
    () => document.body,
    () => null,
  );
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const initialFocusTarget = useRef(initialFocusRef);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!portalContainer) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    // Read once on open: refs are attached before effects run.
    const initial = initialFocusTarget.current?.current;
    (initial?.isConnected ? initial : dialog).focus({ preventScroll: true });

    function handleKeyDown(event: KeyboardEvent) {
      // A portalled Radix alert owns keyboard interaction until dismissed.
      if (
        event.defaultPrevented ||
        document.querySelector('[role="alertdialog"][data-state="open"]')
      )
        return;
      const openDialogs = document.querySelectorAll<HTMLElement>(
        '[role="dialog"][aria-modal="true"]',
      );
      if (openDialogs.item(openDialogs.length - 1) !== dialog) return;

      if (event.key === "Escape") {
        // Let an open Radix popper (e.g. category multi-select) handle Escape first.
        if (document.querySelector("[data-radix-popper-content-wrapper]")) {
          return;
        }
        event.preventDefault();
        onCloseRef.current();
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
  }, [portalContainer]);

  useLayoutEffect(() => {
    const dialog = portalContainer && dialogRef.current;
    if (!dialog) return;
    return () => playSheetExit(dialog);
  }, [portalContainer]);

  const drag = useSheetDrag(onClose, !hideClose);

  const sheet = (
    <div
      ref={dialogRef}
      aria-modal="true"
      aria-label={fullScreenLabel}
      aria-labelledby={title ? titleId : labelledBy}
      role="dialog"
      className="fixed inset-0 z-[9999] flex flex-col justify-end bg-arena-night/75 arena-light:bg-arena-night/45 backdrop-blur-sm animate-[fadeIn_var(--motion-enter)_ease] sm:justify-center sm:items-center sm:p-6"
      onKeyDown={event => {
        if (
          event.key !== "Escape" ||
          event.defaultPrevented ||
          document.querySelector('[role="alertdialog"][data-state="open"]')
        )
          return;
        if (document.querySelector("[data-radix-popper-content-wrapper]")) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
      }}
      onClick={e => {
        if (closeOnOutsideClick && e.target === e.currentTarget) onClose();
      }}
      tabIndex={-1}
    >
      <div
        ref={drag.panel}
        className={cn(
          "mx-auto flex max-h-[88%] w-full max-w-[480px] flex-col rounded-t-arena-card bg-arena-bg-sec shadow-[0_-8px_40px_rgba(0,0,0,.5)] arena-light:shadow-xl motion-safe:animate-[slideUp_var(--motion-sheet)_var(--ease-field)] sm:mb-6 sm:rounded-arena-card",
          scrollHeader &&
            "[@media(max-height:460px)]:max-h-[96%] [@media(max-height:460px)]:overflow-y-auto [@media(max-height:460px)]:mb-0",
          fullScreenLabel &&
            "h-dvh max-h-full rounded-none sm:h-[790px] sm:rounded-arena-card sm:mb-0",
        )}
      >
        {!fullScreenLabel && (
          <div
            {...drag.handle}
            className={cn(
              "-mb-2 flex shrink-0 touch-none justify-center pt-2.5 pb-3",
              !hideClose && "cursor-grab active:cursor-grabbing",
              scrollHeader && "[@media(max-height:460px)]:hidden",
            )}
          >
            <div className="h-1 w-9 rounded-full bg-arena-border" />
          </div>
        )}

        {title && (
          <div
            {...(fullScreenLabel ? undefined : drag.handle)}
            className={cn(
              "flex items-center justify-between gap-2 border-arena-border border-b px-[min(1.25rem,6vw)] pt-3 pb-2.5",
              scrollHeader &&
                "[@media(max-height:460px)]:py-1 [@media(max-height:460px)]:shrink-0",
            )}
          >
            <span
              id={titleId}
              className="min-w-0 text-arena-section font-bold text-arena-text [overflow-wrap:anywhere]"
            >
              {title}
            </span>
            {!hideClose && (
              <Button
                className="size-[44px] min-h-[44px] min-w-[44px] rounded-arena-control border border-arena-border bg-arena-surface text-arena-text-sec hover:bg-arena-surface-el "
                onClick={onClose}
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("close")}
              >
                <X size={14} strokeWidth={2} />
              </Button>
            )}
          </div>
        )}

        <div
          className={cn(
            "flex flex-col flex-1 overflow-hidden",
            !noPad && "px-5 py-4",
            scrollHeader &&
              "[@media(max-height:460px)]:flex-none [@media(max-height:460px)]:overflow-visible [@media(max-height:460px)]:py-2",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );

  // Render via portal at document.body to escape any parent stacking contexts
  // and wait for hydration before attaching a sheet opened by a deep link.
  return portalContainer ? createPortal(sheet, portalContainer) : null;
}

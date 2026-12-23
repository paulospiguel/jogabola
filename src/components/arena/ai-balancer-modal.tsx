"use client";

import { Brain, Users, X, Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { attachDialogFocusTrap } from "@/components/arena/focus-trap";
import { Button } from "@/components/ui/button";
import { Label } from "../ui/label";

interface AiBalancerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (guestsCount: number) => Promise<void>;
  initialGuestsCount?: number;
}

export function AiBalancerModal({
  isOpen,
  onClose,
  onGenerate,
  initialGuestsCount = 0,
}: AiBalancerModalProps) {
  const t = useTranslations("arenaEventDetail.aiBalancer");
  const tCommon = useTranslations("common");
  const titleId = useId();
  const guestsInputId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  const isGeneratingRef = useRef(false);
  const [guestsCount, setGuestsCount] = useState<number>(initialGuestsCount);
  const [isGenerating, setIsGenerating] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
    isGeneratingRef.current = isGenerating;
  }, [onClose, isGenerating]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen || !mounted || !dialogRef.current) return;
    return attachDialogFocusTrap({
      dialog: dialogRef.current,
      onEscape: () => onCloseRef.current(),
      canEscape: () => !isGeneratingRef.current,
    });
  }, [isOpen, mounted]);

  if (!isOpen || !mounted || typeof document === "undefined") return null;

  async function handleGenerate() {
    setIsGenerating(true);
    try {
      await onGenerate(guestsCount);
      onClose();
    } finally {
      setIsGenerating(false);
    }
  }

  return createPortal(
    <>
      {/* Backdrop */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: backdrop click-to-close */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click-to-close */}
      <div
        className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm"
        onClick={!isGenerating ? onClose : undefined}
      />

      {/* Modal Content */}
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fixed left-1/2 top-1/2 z-[90] w-[calc(100%-2rem)] max-w-[400px] -translate-x-1/2 -translate-y-1/2 p-5 outline-none"
      >
        <div className="relative flex flex-col overflow-hidden rounded-arena-card border border-arena-border bg-arena-surface shadow-2xl">
          {/* Top Decorative Header */}
          <div className="relative h-[120px] w-full overflow-hidden bg-gradient-to-br from-arena-surface-el to-arena-bg">
            <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-arena-primary opacity-20 blur-3xl" />
            <div className="absolute -left-10 -bottom-10 h-32 w-32 rounded-full bg-arena-info opacity-20 blur-3xl" />

            <button
              type="button"
              onClick={onClose}
              disabled={isGenerating}
              aria-label={tCommon("close")}
              className="absolute right-3 top-3 z-10 flex size-11 items-center justify-center rounded-full bg-black/30 text-arena-text backdrop-blur-md transition-colors hover:bg-black/50 disabled:opacity-50"
            >
              <X size={18} aria-hidden="true" />
            </button>

            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-arena-card border border-arena-primary/30 bg-arena-primary/10 shadow-[0_0_30px_color-mix(in_srgb,var(--color-arena-primary)_30%,transparent)] backdrop-blur-md">
                <Brain
                  size={32}
                  className="text-arena-primary"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col p-6 pt-5">
            <div className="mb-2 text-center">
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-arena-primary/30 bg-arena-primary/10 px-2.5 py-1 text-arena-label font-bold uppercase tracking-wider text-arena-primary">
                <Zap
                  size={12}
                  className="fill-arena-primary"
                  aria-hidden="true"
                />
                {t("modalSubtitle")}
              </div>
              <h3
                id={titleId}
                className="text-arena-section font-bold text-arena-text"
              >
                {t("modalTitle")}
              </h3>
            </div>

            <p className="mb-6 text-center text-arena-body leading-relaxed text-arena-text-muted">
              {t("pitchDescription")}
            </p>

            <div className="mb-6 rounded-arena-card border border-arena-border bg-arena-bg p-4">
              <Label
                htmlFor={guestsInputId}
                className="mb-2 block text-arena-body font-semibold text-arena-text"
              >
                {t("guestPrompt")}
              </Label>
              <p className="mb-3 text-arena-meta text-arena-text-muted">
                {t("guestLabel")}
              </p>
              <div className="flex items-center gap-3">
                <Users
                  size={18}
                  className="text-arena-text-sec"
                  aria-hidden="true"
                />
                <input
                  id={guestsInputId}
                  type="number"
                  min="0"
                  max="20"
                  value={guestsCount}
                  onChange={e =>
                    setGuestsCount(parseInt(e.target.value, 10) || 0)
                  }
                  disabled={isGenerating}
                  className="flex-1 rounded-arena-control border border-arena-border bg-arena-surface px-4 py-2.5 text-arena-text outline-none focus:border-arena-primary focus:ring-1 focus:ring-arena-primary"
                  placeholder="0"
                />
              </div>
            </div>

            <Button
              type="button"
              onClick={handleGenerate}
              loading={isGenerating}
              className="relative h-[54px] w-full overflow-hidden rounded-arena-card bg-arena-primary text-arena-section font-bold text-arena-bg hover:bg-arena-primary/90"
            >
              {isGenerating ? (
                t("loading")
              ) : (
                <span className="flex items-center gap-2">
                  <Zap size={18} className="fill-arena-bg" />
                  {t("balanceAction")}
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}

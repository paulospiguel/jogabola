"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAnalytics } from "@/providers/analytics";

interface DemoModalProps {
  label?: string;
  className?: string;
}

export function DemoModal({ label, className }: DemoModalProps) {
  const t = useTranslations("homeHero.demo");
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const { logEvent } = useAnalytics();
  const steps = ["event", "attendance", "costs"] as const;

  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        setOpen(next);
        if (next) {
          setStep(0);
          logEvent("landing_demo_opened", undefined, { location: "hero" });
        }
      }}
    >
      <DialogTrigger asChild>
        <button type="button" className={className}>
          {label ?? t("openLabel")}
        </button>
      </DialogTrigger>
      <DialogContent
        className="shadow-xl gap-3 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-2xl border-arena-border bg-arena-bg [&>button:last-child]:text-arena-text p-5 text-arena-text sm:p-7"
        overlayClassName="bg-black/50 backdrop-blur-sm"
      >
        <p className="text-xs font-bold tracking-widest text-arena-primary uppercase">
          {t("eyebrow")}
        </p>
        <DialogTitle className="mt-2 pr-10 font-sora text-2xl font-extrabold text-arena-text">
          {t("title")}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {t("stepsLabel")}
        </DialogDescription>
        <div className="mt-1 grid grid-cols-3 gap-2" aria-hidden="true">
          {steps.map((key, index) => (
            <div
              key={key}
              className={`h-1.5 rounded-full ${index <= step ? "bg-arena-primary" : "bg-arena-border"}`}
            />
          ))}
        </div>
        <div
          className="mt-1 min-h-40 rounded-xl border border-arena-border bg-arena-surface p-4 sm:p-5"
          aria-live="polite"
        >
          <p className="text-xs font-bold text-arena-text-muted">
            {t(`steps.${steps[step]}.label`)}
          </p>
          <h3 className="mt-2 text-lg font-bold">
            {t(`steps.${steps[step]}.title`)}
          </h3>
          <p className="mt-2 text-base leading-7 text-arena-text-sec">
            {t(`steps.${steps[step]}.body`)}
          </p>
          {step === 1 && (
            <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-arena-primary">
              <Check size={16} />
              {t("steps.attendance.result")}
            </div>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep(value => value - 1)}
            className="press inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-bold text-arena-text-sec disabled:opacity-40"
          >
            <ArrowLeft size={16} />
            {t("back")}
          </button>
          {step < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep(value => value + 1)}
              className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-arena-primary px-3 text-sm font-extrabold text-arena-on-primary"
            >
              {t("next")}
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                logEvent("landing_demo_completed", undefined, {
                  location: "hero",
                });
                setOpen(false);
              }}
              className="press min-h-11 rounded-full bg-arena-primary px-3 text-sm font-extrabold text-arena-on-primary"
            >
              {t("done")}
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

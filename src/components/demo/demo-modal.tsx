"use client";
import { CirclePlay } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAnalytics } from "@/providers/analytics";
export function DemoModal() {
  const t = useTranslations("insideGame");
  const locale = useLocale();
  const { logEvent } = useAnalytics();
  const [open, setOpen] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        setOpen(next);
        if (next)
          logEvent("landing_demo_opened", undefined, { location: "hero" });
      }}
    >
      <DialogTrigger asChild>
        <button type="button" className="game-play press">
          <CirclePlay size={42} strokeWidth={1.4} aria-hidden />
          <span>
            {t("watch")}
            <small>{t("summary")}</small>
          </span>
        </button>
      </DialogTrigger>
      <DialogContent className="w-[94vw] max-w-md gap-2 rounded-3xl bg-[#f5f8f5] p-4 text-[#102e22] max-h-[92dvh] overflow-auto">
        <DialogTitle className="pr-10 font-sora font-bold">
          {t("ticket")}
        </DialogTitle>
        <DialogDescription className="text-sm text-[#364d43]">
          {t("demo")}
        </DialogDescription>
        {open && (
          <video
            className="mx-auto max-h-[65dvh] w-full rounded-xl"
            controls
            playsInline
            muted
            autoPlay
            width={780}
            height={1120}
            aria-label={t("demo")}
            src={`/video/callup-${locale}.mp4`}
            onEnded={() =>
              logEvent("landing_demo_completed", undefined, {
                location: "hero",
              })
            }
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

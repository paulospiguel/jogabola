import { Share, Timer } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function EventActionBar({ onShare }: { onShare: () => void }) {
  const t = useTranslations("arenaEventDetail");
  return (
    <>
      <Button
        type="button"
        onClick={onShare}
        variant="outline"
        aria-label={t("shareSheet.title")}
        className="press flex size-11 shrink-0 items-center justify-center rounded-xl border border-arena-border bg-arena-surface hover:bg-arena-surface-el"
      >
        <Share
          aria-hidden="true"
          className="h-5 w-5 text-arena-text-sec"
          strokeWidth={1.8}
        />
      </Button>

      <Link
        href="/timer"
        aria-label={t("actions.timer")}
        className="press flex size-11 shrink-0 items-center justify-center rounded-xl border border-arena-border bg-arena-surface no-underline hover:bg-arena-surface-el"
      >
        <Timer
          aria-hidden="true"
          className="h-5 w-5 text-arena-text-sec"
          strokeWidth={1.8}
        />
      </Link>
    </>
  );
}

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { JbIcon } from "@/components/icons/jb/jb-icon";

interface EventCarouselHeaderProps {
  game: boolean;
  position: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}

export function EventCarouselHeader({
  game,
  position,
  total,
  onPrev,
  onNext,
}: EventCarouselHeaderProps) {
  const t = useTranslations("arenaEvents");
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <span className="inline-flex items-center gap-2 text-arena-body font-bold text-arena-primary">
        <JbIcon name={game ? "ball" : "tactics"} size={20} />
        {t("hero.nextMatch")}
      </span>
      {total > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="press grid size-11 place-items-center rounded-arena-control border border-arena-border text-arena-text hover:bg-arena-surface-el"
            onClick={onPrev}
            aria-label={t("hero.prevEvent")}
          >
            <ChevronLeft size={18} />
          </button>
          <span
            className="min-w-9 text-center text-arena-body font-semibold tabular-nums text-arena-text-sec"
            aria-live="polite"
            aria-atomic="true"
          >
            {position}/{total}
          </span>
          <button
            type="button"
            className="press grid size-11 place-items-center rounded-arena-control border border-arena-border text-arena-text hover:bg-arena-surface-el"
            onClick={onNext}
            aria-label={t("hero.nextEvent")}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

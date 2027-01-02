import { Share } from "lucide-react";
import { useTranslations } from "next-intl";
import { SCREEN_HEADER_ICON_ACTION } from "@/components/arena/screen-header";

export function EventActionBar({ onShare }: { onShare: () => void }) {
  const t = useTranslations("arenaEventDetail");

  return (
    <button
      type="button"
      onClick={onShare}
      aria-label={t("shareSheet.title")}
      className={SCREEN_HEADER_ICON_ACTION}
    >
      <Share aria-hidden="true" className="size-5" strokeWidth={1.8} />
    </button>
  );
}

import { History } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import {
  SCREEN_HEADER_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";

export default async function HistoricalPage() {
  const t = await getTranslations();
  return (
    <div className="jb-page">
      <div className="jb-page-inner mx-auto max-w-2xl space-y-4">
        <ScreenHeader
          title={t("arenaHistorical.title")}
          back={{ href: "/arena", label: t("common.back") }}
        />
        <ArenaEmptyState
          icon={History}
          title={t("arenaHistorical.resultsInEvents")}
          description={t("arenaHistorical.resultsInEventsDescription")}
          action={
            <Link className={SCREEN_HEADER_ACTION} href="/arena/events">
              {t("arenaNav.events")}
            </Link>
          }
        />
      </div>
    </div>
  );
}

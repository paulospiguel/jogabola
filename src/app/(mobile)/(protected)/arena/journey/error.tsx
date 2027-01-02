"use client";

import { useTranslations } from "next-intl";
import { ArenaQueryError } from "@/components/arena/query-state";

export default function JourneyError({ reset }: { reset: () => void }) {
  const t = useTranslations();
  return (
    <div className="mx-auto max-w-lg px-4 pt-12">
      <ArenaQueryError
        title={t("personalJourney.failure")}
        description={t("profileV5.connection")}
        retryLabel={t("common.retry")}
        onRetry={reset}
      />
    </div>
  );
}

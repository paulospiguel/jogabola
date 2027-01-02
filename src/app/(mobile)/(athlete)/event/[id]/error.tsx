"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { ArenaQueryError } from "@/components/arena/query-state";

/** A failed load is not a missing event, so the athlete can try again. */
export default function AthleteEventError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("common");

  useEffect(() => {
    console.error("[athlete event error]", error.digest ?? error.name);
  }, [error]);

  return (
    <main className="mx-auto min-h-svh max-w-md bg-arena-bg px-4 pt-16">
      <ArenaQueryError
        title={t("loadError")}
        retryLabel={t("retry")}
        onRetry={reset}
      />
    </main>
  );
}

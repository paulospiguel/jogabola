"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { ArenaQueryError } from "@/components/arena/query-state";

/**
 * Fallback error boundary for every Arena page without its own `error.tsx`.
 * It renders inside the Arena layout, so the sidebar and top bars stay
 * visible, and it never prints the raw error message (it may carry internal
 * details); only the digest is logged to correlate with server logs.
 */
export default function ArenaError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("common");

  useEffect(() => {
    console.error("[arena error]", error.digest ?? error.name);
  }, [error]);

  return (
    <div className="jb-page">
      <div className="jb-page-inner mx-auto max-w-md pt-10">
        <ArenaQueryError
          title={t("loadError")}
          retryLabel={t("retry")}
          onRetry={reset}
        />
      </div>
    </div>
  );
}

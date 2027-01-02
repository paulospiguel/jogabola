"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";

export default function BillingError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("common");

  useEffect(() => {
    console.error("[billing error]", error);
  }, [error]);

  return (
    <div className="jb-page flex items-center justify-center">
      <div className="jb-page-inner space-y-4 text-center">
        <h2 className="text-arena-section font-bold text-arena-text">
          {t("loadError")}
        </h2>
        {error.digest && (
          <p className="text-arena-meta text-arena-text-muted">
            digest: {error.digest}
          </p>
        )}
        <button
          type="button"
          onClick={reset}
          className="jb-action jb-action-primary press text-arena-body"
        >
          {t("retry")}
        </button>
      </div>
    </div>
  );
}

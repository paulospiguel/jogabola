"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

// Fora de qualquer provider (inclui next-intl), por isso o texto é fixo em pt.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="pt">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "grid",
          placeItems: "center",
          minHeight: "100vh",
          margin: 0,
          padding: 24,
          textAlign: "center",
        }}
      >
        <div>
          <h1 style={{ fontSize: 22 }}>Algo correu mal</h1>
          <p>O erro já foi registado. Tenta outra vez.</p>
          <button
            type="button"
            onClick={reset}
            style={{ padding: "10px 18px" }}
          >
            Tentar novamente
          </button>
        </div>
      </body>
    </html>
  );
}

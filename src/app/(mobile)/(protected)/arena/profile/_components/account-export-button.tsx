"use client";

import { Download } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { exportMyAccount } from "@/actions/account.actions";

export function AccountExportButton() {
  const t = useTranslations("profileV5.accountExport");
  const [failed, setFailed] = useState(false);
  const [pending, startExport] = useTransition();

  function download() {
    setFailed(false);
    startExport(async () => {
      try {
        const result = await exportMyAccount({});
        if (!result.success) {
          setFailed(true);
          return;
        }
        const file = new Blob([JSON.stringify(result.data, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = "jogabola-data.json";
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        className="press pf-row pf-entry"
        onClick={download}
        disabled={pending}
        aria-busy={pending}
      >
        <Download className="pf-icon" aria-hidden />
        <span>
          <b>{pending ? t("busy") : t("title")}</b>
          <small>{t("description")}</small>
        </span>
      </button>
      {failed && (
        <p role="alert" className="pf-muted">
          {t("error")}
        </p>
      )}
    </>
  );
}

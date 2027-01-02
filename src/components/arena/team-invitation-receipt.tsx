"use client";

import { CheckCircle2, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  SCREEN_HEADER_ACTION,
  SCREEN_HEADER_PRIMARY_ACTION,
} from "./screen-header";

interface TeamInvitationReceiptProps {
  invitation: { name: string; path: string; emailSent: boolean };
  onClose: () => void;
}

export function TeamInvitationReceipt({
  invitation,
  onClose,
}: TeamInvitationReceiptProps) {
  const t = useTranslations("teamInvitation");
  const common = useTranslations("common");
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState("");

  async function copyInvitation() {
    const url = new URL(invitation.path, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setManualLink(url);
    }
  }

  return (
    <div className="space-y-4 p-5">
      <output className="flex items-start gap-2 text-arena-body text-arena-text">
        <CheckCircle2
          className="mt-0.5 size-5 shrink-0 text-arena-primary"
          aria-hidden
        />
        {t(invitation.emailSent ? "sent" : "readyToShare", {
          name: invitation.name,
        })}
      </output>
      {manualLink && (
        <input
          aria-label={t("invitationLink")}
          className="min-h-11 w-full rounded-arena-control border border-arena-border bg-arena-surface px-3 text-arena-body"
          value={manualLink}
          readOnly
          onFocus={event => event.currentTarget.select()}
        />
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={SCREEN_HEADER_ACTION}
          onClick={copyInvitation}
        >
          <Copy size={17} aria-hidden />
          {t(copied ? "copied" : "copy")}
        </button>
        <button
          type="button"
          className={SCREEN_HEADER_PRIMARY_ACTION}
          onClick={onClose}
        >
          {common("close")}
        </button>
      </div>
    </div>
  );
}

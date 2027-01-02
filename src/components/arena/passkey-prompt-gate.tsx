"use client";

import { Check, Fingerprint, LockKeyhole } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { canUseDevicePasskey, registerPasskey } from "@/lib/auth-client";
import { BottomSheet } from "./bottom-sheet";
import { canRefuseForever, shouldOfferPasskey } from "./passkey-prompt-policy";
import "./passkey-prompt.css";

interface PasskeyPromptGateProps {
  enabled: boolean;
  userId: string;
}

type Status = "idle" | "waiting" | "done" | "cancelled" | "error";

const PROMPT_DELAY = 1200;
const OPEN_DIALOG =
  '[role="dialog"]:not([data-state="closed"]), [role="alertdialog"]:not([data-state="closed"])';

const storageKey = (name: string, userId: string) =>
  `jogabola-passkey-prompt-${name}-${userId}`;

export function PasskeyPromptGate({ enabled, userId }: PasskeyPromptGateProps) {
  const t = useTranslations("passkeyPrompt");
  const router = useRouter();
  const isHome = usePathname() === "/arena";
  const titleId = useId();
  const [attempt, setAttempt] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (!enabled || !isHome) return;

    const countKey = storageKey("count", userId);
    const attempts = Number(localStorage.getItem(countKey) || "0");
    const offer = shouldOfferPasskey({
      attempts,
      refused: Boolean(localStorage.getItem(storageKey("refused", userId))),
      skippedThisSession: Boolean(
        sessionStorage.getItem(storageKey("skipped", userId)),
      ),
    });
    if (!offer) return;

    let active = true;
    const timer = setTimeout(async () => {
      if (!(await canUseDevicePasskey())) return;
      // Never on top of something the person is already doing.
      if (!active || document.querySelector(OPEN_DIALOG)) return;
      localStorage.setItem(countKey, String(attempts + 1));
      setAttempt(attempts + 1);
      setIsOpen(true);
    }, PROMPT_DELAY);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [enabled, isHome, userId]);

  if (!isOpen) return null;

  const waiting = status === "waiting";
  const done = status === "done";

  async function handleRegister() {
    setStatus("waiting");
    const result = await registerPasskey();
    if (result.ok || result.code === "alreadyRegistered") {
      localStorage.setItem(storageKey("refused", userId), "true");
      setStatus("done");
      return;
    }
    setStatus(result.code === "cancelled" ? "cancelled" : "error");
  }

  function handleClose() {
    // The system prompt is open: closing now would hide its result.
    if (waiting) return;
    sessionStorage.setItem(storageKey("skipped", userId), "true");
    setIsOpen(false);
    if (done) router.refresh();
  }

  function handleRefuseForever() {
    localStorage.setItem(storageKey("refused", userId), "true");
    setIsOpen(false);
  }

  return (
    <BottomSheet onClose={handleClose} labelledBy={titleId} noPad>
      <div className="passkey-prompt" data-status={status}>
        <div className="passkey-pitch" aria-hidden="true">
          <svg
            aria-hidden="true"
            viewBox="0 0 360 148"
            fill="none"
            preserveAspectRatio="xMidYMid slice"
          >
            <g className="passkey-lines">
              <path d="M180 0v22M180 126v22" />
              <path d="M-60 24H44v100H-60M44 54a34 34 0 0 1 0 40" />
              <path d="M420 24H316v100h104M316 54a34 34 0 0 0 0 40" />
            </g>
            <circle className="passkey-circle" cx="180" cy="74" r="52" />
            <circle
              className="passkey-run"
              cx="180"
              cy="74"
              r="52"
              pathLength="100"
            />
          </svg>
          <span className="passkey-mark">
            {done ? (
              <Check size={84} strokeWidth={2.5} />
            ) : (
              <Fingerprint size={60} strokeWidth={1.4} />
            )}
          </span>
        </div>

        <div className="passkey-copy">
          <h2 id={titleId}>{t(done ? "successTitle" : "title")}</h2>
          <p>{t(done ? "successDescription" : "description")}</p>
          {!done && (
            <p className="passkey-privacy">
              <LockKeyhole size={15} strokeWidth={2} aria-hidden="true" />
              <span>{t("privacy")}</span>
            </p>
          )}
        </div>

        <div aria-live="polite" className="passkey-live">
          {done && <span className="sr-only">{t("successTitle")}</span>}
          {(status === "cancelled" || status === "error") && (
            <p className="passkey-note motion-enter" data-tone={status}>
              {t(status)}
            </p>
          )}
        </div>

        <div className="passkey-actions">
          <Button
            key={done ? "done" : "enable"}
            autoFocus={done}
            loading={waiting}
            onClick={done ? handleClose : handleRegister}
            className="press h-12 w-full rounded-arena-control bg-arena-primary font-bold text-arena-body text-arena-on-primary hover:bg-arena-primary/90"
          >
            {t(done ? "done" : waiting ? "waiting" : "yes")}
          </Button>
          {!done && (
            <div className="passkey-later">
              <button
                type="button"
                className="press"
                disabled={waiting}
                onClick={handleClose}
              >
                {t("skip")}
              </button>
              {canRefuseForever(attempt) && (
                <button
                  type="button"
                  className="press"
                  disabled={waiting}
                  onClick={handleRefuseForever}
                >
                  {t("no")}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}

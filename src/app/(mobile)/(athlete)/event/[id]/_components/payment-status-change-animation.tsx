"use client";

import { AnimatePresence, motion } from "framer-motion";
import Lottie from "lottie-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import RejectedAnimation from "@/assets/lottie/Rejected.json";
import SuccessAnimation from "@/assets/lottie/Success.json";
import { PAYMENT_STATUS } from "@/constants/payments";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const APPROVED_STATUSES = new Set<string>([
  PAYMENT_STATUS.PAID,
  PAYMENT_STATUS.APPROVED,
]);
const REJECTED_STATUSES = new Set<string>([
  PAYMENT_STATUS.FAILED,
  PAYMENT_STATUS.REJECTED,
]);

interface PaymentStatusChangeAnimationProps {
  paymentId: number;
  status: string;
}

/** Plays a one-shot lottie when the payment status changes vs the last value
 * the user saw (persisted in localStorage). Approved → Success, rejected →
 * Rejected. No animation on first view or unchanged status. */
export function PaymentStatusChangeAnimation({
  paymentId,
  status,
}: PaymentStatusChangeAnimationProps) {
  const t = useTranslations("common");
  const [anim, setAnim] = useState<"success" | "reject" | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const key = `payment-status-seen-${paymentId}`;
    const motionPreference = window.matchMedia(REDUCED_MOTION);
    let prev: string | null;
    try {
      prev = localStorage.getItem(key);
      localStorage.setItem(key, status);
    } catch {
      // Storage is optional. The payment details are always visible in the tab.
      return;
    }

    if (prev && prev !== status && !motionPreference.matches) {
      if (APPROVED_STATUSES.has(status)) setAnim("success");
      else if (REJECTED_STATUSES.has(status)) setAnim("reject");
    }
  }, [paymentId, status]);

  useEffect(() => {
    if (!anim) return;
    const preference = window.matchMedia(REDUCED_MOTION);
    const dismiss = () => setAnim(null);
    preference.addEventListener("change", dismiss);
    return () => {
      preference.removeEventListener("change", dismiss);
      window.clearTimeout(closeTimer.current);
    };
  }, [anim]);

  return (
    <AnimatePresence>
      {anim && (
        <motion.button
          type="button"
          aria-label={t("close")}
          className="press fixed inset-0 z-[60] flex items-center justify-center bg-arena-bg/75 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setAnim(null)}
        >
          <Lottie
            animationData={
              anim === "success" ? SuccessAnimation : RejectedAnimation
            }
            loop={false}
            onComplete={() => {
              closeTimer.current = window.setTimeout(() => setAnim(null), 900);
            }}
            style={{ width: 200, height: 200 }}
          />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

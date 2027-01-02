import { PAYMENT_STATUS } from "@/constants/payments";

export type ProofRequestStatus = "sending" | "sent" | "unknown";

export const PROOF_PAYMENT_STATUSES: string[] = [
  PAYMENT_STATUS.PENDING,
  PAYMENT_STATUS.REVIEW_REQUIRED,
  PAYMENT_STATUS.PAID_UNVERIFIED,
];

export function supportsProof(method: string, status: string) {
  return (
    (method === "mbway" || method === "transfer") &&
    PROOF_PAYMENT_STATUSES.includes(status)
  );
}

export interface ReviewDestination {
  name: string | null;
  suffix: string;
}

interface Settings {
  mbwayEnabled: boolean;
  mbwayName: string | null;
  mbwayPhone: string | null;
  transferEnabled: boolean;
  transferName: string | null;
  transferIban: string | null;
  payoutReconfigureRequiredAt: Date | null;
}

// A current reference for comparison, never a claim about a past transfer.
export function reviewDestination(
  method: string,
  settings: Settings | null,
): ReviewDestination | null {
  if (!settings || settings.payoutReconfigureRequiredAt) return null;
  const mobile = method === "mbway" && settings.mbwayEnabled;
  if (!mobile && (method !== "transfer" || !settings.transferEnabled))
    return null;
  const name = mobile ? settings.mbwayName : settings.transferName;
  const digits = (
    mobile ? settings.mbwayPhone : settings.transferIban
  )?.replace(/\s/g, "");
  const count = mobile ? 3 : 4;
  if (!digits || digits.length <= count) return null;
  return { name: name?.trim() || null, suffix: digits.slice(-count) };
}

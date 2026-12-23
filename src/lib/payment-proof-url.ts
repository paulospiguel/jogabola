import { isExpiredProof, type ProofExtension } from "@/lib/payment-proof-file";

const PROOF_FILENAME = /^[a-z\d_-]+\.(jpg|jpeg|png|webp|heic|heif|pdf)$/i;

/** Legacy public references are parsed into keys of the same private namespace. */
export function paymentProofReference(
  value: string | null | undefined,
  paymentId: number,
  legacyBase = process.env.R2_PUBLIC_URL,
): { key: string; extension: ProofExtension } | undefined {
  if (!value) return undefined;
  const prefix = `payment-proofs/${paymentId}/`;
  const base = legacyBase?.trim().replace(/\/+$/, "");
  const legacyPrefix = base?.startsWith("https://") ? `${base}/` : undefined;
  const key =
    legacyPrefix && value.startsWith(legacyPrefix)
      ? value.slice(legacyPrefix.length)
      : value;
  if (!key.startsWith(prefix)) return undefined;
  const match = PROOF_FILENAME.exec(key.slice(prefix.length));
  if (!match) return undefined;
  return { key, extension: match[1].toLowerCase() as ProofExtension };
}

export function paymentProofPath(
  proofId: number | null,
  createdAt: Date | null,
  value: string | null,
  paymentId: number,
) {
  if (!proofId || isExpiredProof(createdAt)) return undefined;
  const reference = paymentProofReference(value, paymentId);
  return reference
    ? `/api/payment-proofs/${proofId}?file=proof.${reference.extension}`
    : undefined;
}

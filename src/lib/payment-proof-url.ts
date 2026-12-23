/** Accept only objects uploaded to this payment's folder in our public bucket. */
export function paymentProofUrl(
  value: string | null | undefined,
  paymentId: number,
  base = process.env.R2_PUBLIC_URL,
) {
  if (!value || !base) return undefined;
  const prefix = `${base.trim().replace(/\/+$/, "")}/payment-proofs/${paymentId}/`;
  if (!prefix.startsWith("https://") || !value.startsWith(prefix))
    return undefined;
  const key = value.slice(prefix.length);
  return /^[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp|heic|heif|pdf)$/i.test(key)
    ? value
    : undefined;
}

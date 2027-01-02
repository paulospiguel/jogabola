export const MAX_PAYMENT_PROOF_BYTES = 2 * 1024 * 1024;
export const PAYMENT_PROOF_RETENTION_DAYS = 90;

export const PROOF_CONTENT_TYPES = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  pdf: "application/pdf",
} as const;

export type ProofExtension = keyof typeof PROOF_CONTENT_TYPES;

const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx"]);
const HEIF_BRANDS = new Set(["mif1", "msf1"]);

export function detectProofExtension(bytes: Buffer): ProofExtension | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }
  if (
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return "png";
  }
  if (
    bytes.toString("latin1", 0, 4) === "RIFF" &&
    bytes.toString("latin1", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  if (bytes.toString("latin1", 0, 5) === "%PDF-") return "pdf";
  if (bytes.toString("latin1", 4, 8) === "ftyp") {
    const brand = bytes.toString("latin1", 8, 12);
    if (HEIC_BRANDS.has(brand)) return "heic";
    if (HEIF_BRANDS.has(brand)) return "heif";
  }
  return null;
}

export function acceptsProofMimeType(
  declared: string,
  extension: ProofExtension,
) {
  const expected = PROOF_CONTENT_TYPES[extension];
  return (
    declared === "" ||
    declared === expected ||
    (extension === "jpg" && declared === "image/jpg") ||
    ((extension === "heic" || extension === "heif") &&
      (declared === "image/heic" || declared === "image/heif"))
  );
}

export function isExpiredProof(createdAt: Date | null, now = new Date()) {
  return (
    !createdAt ||
    now.getTime() - createdAt.getTime() >=
      PAYMENT_PROOF_RETENTION_DAYS * 86_400_000
  );
}

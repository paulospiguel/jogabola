import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  PROOF_CONTENT_TYPES,
  type ProofExtension,
} from "@/lib/payment-proof-file";

function requireEnv(key: string): string {
  const value = process.env[key]?.trim();
  if (!value) throw new Error(`Missing required env var: ${key}`);
  return value;
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ENDPOINT?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET_NAME?.trim() &&
      process.env.R2_PUBLIC_URL?.trim(),
  );
}

function normalizeBaseUrl(value: string) {
  return value.replace(/\/+$/, "");
}

let r2Client: S3Client | null = null;

function getR2Client() {
  r2Client ??= new S3Client({
    region: "auto",
    forcePathStyle: true,
    endpoint: normalizeBaseUrl(requireEnv("R2_ENDPOINT")),
    credentials: {
      accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
  });

  return r2Client;
}

export function getR2PublicUrl(key: string) {
  const baseUrl = normalizeBaseUrl(requireEnv("R2_PUBLIC_URL"));
  const safeKey = key
    .split("/")
    .map(segment => encodeURIComponent(segment))
    .join("/");

  return `${baseUrl}/${safeKey}`;
}

export async function getPresignedUploadUrl(
  key: string,
  contentType: string,
  expiresIn: number = 300,
) {
  const expiresInSeconds = Math.min(Math.max(expiresIn, 1), 3600);

  return getSignedUrl(
    getR2Client(),
    new PutObjectCommand({
      Bucket: requireEnv("R2_BUCKET_NAME"),
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn: expiresInSeconds },
  );
}

function getPrivateProofBucket() {
  const bucket = requireEnv("R2_PRIVATE_PROOFS_BUCKET_NAME");
  if (bucket === process.env.R2_BUCKET_NAME?.trim()) {
    throw new Error("Payment proofs require a separate private R2 bucket");
  }
  return bucket;
}

export async function uploadPrivateProof(
  key: string,
  extension: ProofExtension,
  body: Buffer,
) {
  const disposition = extension === "pdf" ? "attachment" : "inline";
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: getPrivateProofBucket(),
      Key: key,
      ContentType: PROOF_CONTENT_TYPES[extension],
      ContentDisposition: `${disposition}; filename="comprovativo.${extension}"`,
      ContentLength: body.length,
      CacheControl: "private, no-store",
      Body: body,
    }),
  );
}

export async function deletePrivateProof(key: string) {
  await getR2Client().send(
    new DeleteObjectCommand({ Bucket: getPrivateProofBucket(), Key: key }),
  );
}

export async function getPrivateProofDownloadUrl(key: string) {
  return getSignedUrl(
    getR2Client(),
    new GetObjectCommand({
      Bucket: getPrivateProofBucket(),
      Key: key,
    }),
    { expiresIn: 60 },
  );
}

"use client";

import { useState } from "react";
import { submitPaymentProof } from "@/actions/payments/payments.actions";

type UploadState =
  | { status: "idle" }
  | { status: "uploading" }
  | { status: "success" }
  | { status: "error"; code: string };

export function useProofUpload({
  paymentId,
  onSuccess,
}: {
  paymentId: number;
  onSuccess: () => void;
}) {
  const [state, setState] = useState<UploadState>({ status: "idle" });

  async function upload(file: File) {
    setState({ status: "uploading" });
    try {
      const input = new FormData();
      input.set("paymentId", String(paymentId));
      input.set("file", file);
      const result = await submitPaymentProof(input);
      if (!result.success) {
        setState({ status: "error", code: result.error.code });
        return;
      }

      setState({ status: "success" });
      onSuccess();
    } catch {
      setState({ status: "error", code: "PROOF_UPLOAD_FAILED" });
    }
  }

  return { state, upload };
}

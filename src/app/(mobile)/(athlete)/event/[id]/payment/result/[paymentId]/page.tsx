import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageLoader } from "@/components/ui/page-loader";
import { PaymentResultClient } from "./_components/payment-result-client";

interface Props {
  params: Promise<{ id: string; paymentId: string }>;
}

export default async function PaymentResultPage({ params }: Props) {
  const { id, paymentId } = await params;
  const paymentIdNum = Number(paymentId);

  if (
    !id ||
    !/^\d+$/.test(paymentId) ||
    !Number.isSafeInteger(paymentIdNum) ||
    paymentIdNum < 1
  ) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <PageLoader className="min-h-screen bg-arena-bg justify-center" />
      }
    >
      <PaymentResultClient paymentId={paymentIdNum} eventRef={id} />
    </Suspense>
  );
}

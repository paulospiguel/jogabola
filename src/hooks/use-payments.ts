"use client";

import { useQuery } from "@tanstack/react-query";
import type { PaymentOverviewStatus } from "@/constants/payments";
import { useTeams } from "./use-teams";

export interface Payment {
  id: string;
  amount: string;
  method: string;
  status: PaymentOverviewStatus;
  score: "low" | "medium" | "high";
  date: string;
  proofUrl?: string;
  player: {
    id: string;
    name: string;
    email?: string;
    image?: string | null;
    isVerified: boolean;
    createdAt: string;
  };
  event: {
    id: number;
    title: string;
    status: string;
  };
}

export type PaymentDetail = {
  id: number;
  status: string;
  method: string;
  amountCents: number;
  currency: string;
  payerName: string | null;
  teamName: string;
  eventTitle: string;
  eventId: number;
  transferRequiresProof: boolean;
};

export function usePayments() {
  const { activeTeamId } = useTeams();

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["payments", activeTeamId],
    enabled: !!activeTeamId,
    queryFn: async (): Promise<Payment[]> => {
      if (!activeTeamId) return [];

      const { getTeamPayments } = await import(
        "@/actions/payments/payments.actions"
      );
      const res = await getTeamPayments({ teamId: activeTeamId });

      if (!res.success) {
        throw new Error("Failed to fetch payments");
      }

      return res.data as Payment[];
    },
    staleTime: 1000 * 60 * 5,
  });

  return {
    payments: data ?? [],
    isLoading,
    isFetching,
    error,
    refetch,
  };
}

const DEFINITIVE_PAYMENT_ERRORS = [
  "UNAUTHORIZED",
  "FORBIDDEN",
  "PAYMENT_NOT_FOUND",
  "Pagamento não encontrado",
] as const;

function shouldRetryPaymentQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (
    error instanceof Error &&
    DEFINITIVE_PAYMENT_ERRORS.some(code => error.message.includes(code))
  ) {
    return false;
  }
  return failureCount < 1;
}

export function usePayment(
  paymentId: number | null,
  guestAccessToken?: string,
) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["payment", paymentId, guestAccessToken ?? null],
    enabled: !!paymentId,
    refetchOnWindowFocus: true,
    retry: shouldRetryPaymentQuery,
    queryFn: async () => {
      if (!paymentId) return null;
      const { getPaymentById } = await import(
        "@/actions/payments/payments.actions"
      );
      const res = await getPaymentById(paymentId, guestAccessToken);
      if (!res.success) {
        throw new Error(res.error);
      }
      return res.data;
    },
    staleTime: 0, // Always refetch — payment status changes when captain approves
  });

  return {
    payment: data ?? null,
    isLoading,
    error,
    refetch,
  };
}

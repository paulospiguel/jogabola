"use client";

import { useQuery } from "@tanstack/react-query";
import type { PaymentOverviewStatus } from "@/constants/payments";
import { useSession } from "@/lib/auth-client";
import type {
  ProofRequestStatus,
  ReviewDestination,
} from "@/lib/payment-review";
import { useTeams } from "./use-teams";

export interface Payment {
  id: string;
  amount: string;
  method: string;
  status: PaymentOverviewStatus;
  score?: "low" | "medium" | "high";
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

export interface Charge extends Payment {
  version: string;
  reviewerId?: string;
  destination?: ReviewDestination | null;
  proofRequestStatus?: ProofRequestStatus | null;
  canSubmitProof?: boolean;
  unavailableProof?: boolean;
  currency: string;
  amountCents: number;
  transferRequiresProof: boolean;
  event: Payment["event"] & { startsAt: string };
}
export function usePayments(archiveId?: number) {
  const { activeTeamId: current, activeTeamCan } = useTeams();
  const activeTeamId = archiveId ?? current;
  const { data: session } = useSession();

  const { data, isPending, isFetching, error, refetch } = useQuery({
    queryKey: [
      "payments",
      activeTeamId,
      activeTeamCan("payments.manage"),
      !!archiveId,
      session?.user.id,
    ],
    enabled: !!activeTeamId && !!session?.user.id,
    queryFn: async (): Promise<Charge[]> => {
      if (!activeTeamId) return [];

      const { getTeamPayments } = await import(
        "@/actions/payments/payments.actions"
      );
      const res = await getTeamPayments({ teamId: activeTeamId });

      if (!res.success) {
        throw new Error("Failed to fetch payments");
      }

      return res.data as Charge[];
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: 1,
  });

  return {
    payments: data ?? [],
    isLoading: isPending && !!activeTeamId,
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

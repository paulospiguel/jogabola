import type { Payment } from "@/hooks/use-payments";
/**
 * A single query's state, in the minimal shape
 * `derivePaymentsPageQueryState` needs. Mirrors the subset of TanStack
 * Query's `UseQueryResult` this screen cares about (same contract as
 * `use-dashboard.ts`'s `RawQuerySnapshot`), so the composition logic below
 * stays framework-free and unit-testable without rendering a real query.
 */
export interface RawQuerySnapshot<T> {
  data: T | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: () => void;
}

export interface PaymentsSectionState {
  payments: Payment[];
  isInitialLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: () => void;
}

export interface SettingsSectionState<TSettings> {
  settings: TSettings | undefined;
  isInitialLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: () => void;
}

export interface DerivePaymentsPageQueryStateInput<TSettings> {
  payments: RawQuerySnapshot<Payment[]>;
  settings: RawQuerySnapshot<TSettings>;
}

export interface PaymentsPageQueryState<TSettings> {
  paymentsState: PaymentsSectionState;
  settingsState: SettingsSectionState<TSettings>;
}

/**
 * Composes the payments and payment-settings query snapshots into two
 * fully independent section states — this screen has two unrelated data
 * sources (the list of charges, and the team's accepted payment methods),
 * and neither may be allowed to wipe the other. A failed payments fetch
 * never touches `settingsState`, and a failed settings fetch never
 * touches `paymentsState`: each section's data, loading, error and
 * refetch come only from its own query. `payments` only ever falls back
 * to `[]` (and `settings` only ever falls back to `undefined`) when the
 * query genuinely has nothing yet — an error response is never silently
 * converted into "empty", so callers can tell "zero payments" apart from
 * "failed to load payments", and can gate metrics (totals, counts) on
 * having real data instead of rendering a misleading zero while loading
 * or erroring.
 */
export function derivePaymentsPageQueryState<TSettings>(
  input: DerivePaymentsPageQueryStateInput<TSettings>,
): PaymentsPageQueryState<TSettings> {
  return {
    paymentsState: {
      payments: input.payments.data ?? [],
      isInitialLoading: input.payments.isLoading,
      isFetching: input.payments.isFetching,
      error: input.payments.error,
      refetch: input.payments.refetch,
    },
    settingsState: {
      settings: input.settings.data,
      isInitialLoading: input.settings.isLoading,
      isFetching: input.settings.isFetching,
      error: input.settings.error,
      refetch: input.settings.refetch,
    },
  };
}

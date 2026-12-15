import { describe, expect, it } from "vitest";
import { PAYMENT_OVERVIEW_STATUS, PAYMENT_STATUS } from "@/constants/payments";
import {
  isReviewPaymentStatus,
  isSettledPaymentStatus,
  isTerminalPaymentStatus,
  paymentStatusPriority,
  toUiPaymentStatus,
} from "@/lib/payment-status";

describe("payment status helpers", () => {
  it("identifies settled payment statuses", () => {
    expect(isSettledPaymentStatus(PAYMENT_STATUS.APPROVED)).toBe(true);
    expect(isSettledPaymentStatus(PAYMENT_STATUS.PAID)).toBe(true);
    expect(isSettledPaymentStatus(PAYMENT_STATUS.PAID_UNVERIFIED)).toBe(false);
    expect(isSettledPaymentStatus(PAYMENT_STATUS.REVIEW_REQUIRED)).toBe(false);
    expect(isSettledPaymentStatus(PAYMENT_STATUS.PENDING)).toBe(false);
    expect(isSettledPaymentStatus(PAYMENT_STATUS.REFUNDED)).toBe(false);
    expect(isSettledPaymentStatus(PAYMENT_STATUS.CREDITED)).toBe(false);
    expect(isSettledPaymentStatus(null)).toBe(false);
    expect(isSettledPaymentStatus(undefined)).toBe(false);
  });

  it("identifies review payment statuses", () => {
    expect(isReviewPaymentStatus(PAYMENT_STATUS.PAID_UNVERIFIED)).toBe(true);
    expect(isReviewPaymentStatus(PAYMENT_STATUS.REVIEW_REQUIRED)).toBe(true);
    expect(isReviewPaymentStatus(PAYMENT_STATUS.APPROVED)).toBe(false);
    expect(isReviewPaymentStatus(PAYMENT_STATUS.PENDING)).toBe(false);
    expect(isReviewPaymentStatus(null)).toBe(false);
  });

  it("identifies terminal payment statuses", () => {
    expect(isTerminalPaymentStatus(PAYMENT_STATUS.APPROVED)).toBe(true);
    expect(isTerminalPaymentStatus(PAYMENT_STATUS.PAID)).toBe(true);
    expect(isTerminalPaymentStatus(PAYMENT_STATUS.REFUNDED)).toBe(true);
    expect(isTerminalPaymentStatus(PAYMENT_STATUS.CREDITED)).toBe(true);
    expect(isTerminalPaymentStatus(PAYMENT_STATUS.PENDING)).toBe(false);
    expect(isTerminalPaymentStatus(PAYMENT_STATUS.PAID_UNVERIFIED)).toBe(false);
    expect(isTerminalPaymentStatus(PAYMENT_STATUS.REVIEW_REQUIRED)).toBe(false);
    expect(isTerminalPaymentStatus(PAYMENT_STATUS.REJECTED)).toBe(false);
    expect(isTerminalPaymentStatus(PAYMENT_STATUS.FAILED)).toBe(false);
    expect(isTerminalPaymentStatus(undefined)).toBe(false);
  });

  it("orders payment status priority consistently", () => {
    expect(paymentStatusPriority(PAYMENT_STATUS.APPROVED)).toBe(4);
    expect(paymentStatusPriority(PAYMENT_STATUS.PAID)).toBe(4);
    expect(paymentStatusPriority(PAYMENT_STATUS.PAID_UNVERIFIED)).toBe(3);
    expect(paymentStatusPriority(PAYMENT_STATUS.REVIEW_REQUIRED)).toBe(3);
    expect(paymentStatusPriority(PAYMENT_STATUS.PENDING)).toBe(2);
    expect(paymentStatusPriority(PAYMENT_STATUS.REJECTED)).toBe(1);
    expect(paymentStatusPriority(PAYMENT_STATUS.FAILED)).toBe(1);
    expect(paymentStatusPriority(PAYMENT_STATUS.CREDITED)).toBe(0);
    expect(paymentStatusPriority(PAYMENT_STATUS.REFUNDED)).toBe(0);
    expect(paymentStatusPriority("unknown")).toBe(-1);
    expect(paymentStatusPriority(null)).toBe(-1);
    expect(paymentStatusPriority(undefined)).toBe(-1);
  });
});

describe("toUiPaymentStatus", () => {
  it("maps paid_unverified and review_required to validating", () => {
    expect(toUiPaymentStatus(PAYMENT_STATUS.PAID_UNVERIFIED)).toBe(
      PAYMENT_OVERVIEW_STATUS.VALIDATING,
    );
    expect(toUiPaymentStatus(PAYMENT_STATUS.REVIEW_REQUIRED)).toBe(
      PAYMENT_OVERVIEW_STATUS.VALIDATING,
    );
  });

  it("maps approved and paid to confirmed", () => {
    expect(toUiPaymentStatus(PAYMENT_STATUS.APPROVED)).toBe(
      PAYMENT_OVERVIEW_STATUS.CONFIRMED,
    );
    expect(toUiPaymentStatus(PAYMENT_STATUS.PAID)).toBe(
      PAYMENT_OVERVIEW_STATUS.CONFIRMED,
    );
  });

  it("maps rejected and failed to refused", () => {
    expect(toUiPaymentStatus(PAYMENT_STATUS.REJECTED)).toBe(
      PAYMENT_OVERVIEW_STATUS.REFUSED,
    );
    expect(toUiPaymentStatus(PAYMENT_STATUS.FAILED)).toBe(
      PAYMENT_OVERVIEW_STATUS.REFUSED,
    );
  });

  it("maps refunded, credited, and pending to their overview statuses", () => {
    expect(toUiPaymentStatus(PAYMENT_STATUS.REFUNDED)).toBe(
      PAYMENT_OVERVIEW_STATUS.REFUNDED,
    );
    expect(toUiPaymentStatus(PAYMENT_STATUS.CREDITED)).toBe(
      PAYMENT_OVERVIEW_STATUS.CREDITED,
    );
    expect(toUiPaymentStatus(PAYMENT_STATUS.PENDING)).toBe(
      PAYMENT_OVERVIEW_STATUS.PENDING,
    );
  });

  it("passes through an unknown status", () => {
    const unknownStatus = "processing";

    expect(toUiPaymentStatus(unknownStatus)).toBe(unknownStatus);
  });
});

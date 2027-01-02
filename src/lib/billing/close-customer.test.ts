import { beforeEach, describe, expect, it, vi } from "vitest";

const customers = vi.hoisted(() => ({ del: vi.fn(), retrieve: vi.fn() }));
vi.mock("./stripe", () => ({ getStripe: () => ({ customers }) }));

const { closeStripeCustomer } = await import("./close-customer");
const missing = Object.assign(new Error("No such customer"), {
  code: "resource_missing",
});

describe("closeStripeCustomer", () => {
  beforeEach(() => vi.resetAllMocks());

  it("deletes the customer", async () => {
    customers.del.mockResolvedValue({ deleted: true });
    await closeStripeCustomer("cus_1");
    expect(customers.del.mock.calls[0][0]).toBe("cus_1");
    expect(customers.retrieve).not.toHaveBeenCalled();
  });

  it("accepts a customer that an earlier attempt deleted", async () => {
    customers.del.mockRejectedValue(missing);
    customers.retrieve.mockResolvedValue({ id: "cus_1", deleted: true });
    await expect(closeStripeCustomer("cus_1")).resolves.toBeUndefined();
  });

  it("fails for a customer that Stripe does not know", async () => {
    customers.del.mockRejectedValue(missing);
    customers.retrieve.mockRejectedValue(missing);
    await expect(closeStripeCustomer("cus_1")).rejects.toBe(missing);
  });

  it("fails when Stripe does not answer", async () => {
    const down = new Error("timeout");
    customers.del.mockRejectedValue(down);
    await expect(closeStripeCustomer("cus_1")).rejects.toBe(down);
    expect(customers.retrieve).not.toHaveBeenCalled();
  });
});

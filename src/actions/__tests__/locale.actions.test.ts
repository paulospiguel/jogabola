import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  setCookie: vi.fn(),
  getAuthUser: vi.fn(),
  set: vi.fn(),
  where: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ set: mocks.setCookie }),
}));
vi.mock("@/lib/action-helpers", () => ({ getAuthUser: mocks.getAuthUser }));
vi.mock("@/db/client", () => ({
  db: { update: () => ({ set: mocks.set }) },
}));

import { setLocale } from "../locale.actions";

describe("setLocale", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAuthUser.mockResolvedValue({ id: "u1" });
    mocks.set.mockReturnValue({ where: mocks.where });
    mocks.where.mockResolvedValue(undefined);
  });

  it("saves the choice for a signed-in person", async () => {
    expect(await setLocale("fr")).toEqual({
      success: true,
      data: { locale: "fr" },
    });
    expect(mocks.setCookie).toHaveBeenCalledWith(
      "NEXT_LOCALE",
      "fr",
      expect.anything(),
    );
    expect(mocks.set).toHaveBeenCalledWith({ locale: "fr" });
  });

  it("changes only the cookie without a session", async () => {
    mocks.getAuthUser.mockResolvedValue(null);
    expect((await setLocale("en")).success).toBe(true);
    expect(mocks.setCookie).toHaveBeenCalledOnce();
    expect(mocks.set).not.toHaveBeenCalled();
  });

  it("keeps the cookie when the account cannot be updated", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.where.mockRejectedValue(new Error("db down"));
    expect((await setLocale("es")).success).toBe(true);
    expect(mocks.setCookie).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it.each(["de", "", null, 3])("rejects %s", async input => {
    expect((await setLocale(input)).success).toBe(false);
    expect(mocks.setCookie).not.toHaveBeenCalled();
    expect(mocks.set).not.toHaveBeenCalled();
  });
});

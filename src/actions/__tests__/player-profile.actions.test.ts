import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  selectRows: vi.fn(),
  insert: vi.fn(),
  updateVisibility: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@/db/client", () => ({
  db: {
    transaction: (fn: (tx: unknown) => unknown) =>
      fn({
        select: () => ({
          from: () => ({
            where: () => ({
              limit: () =>
                Object.assign(mocks.selectRows(), {
                  for: async () => [{ image: null }],
                }),
            }),
          }),
        }),
        insert: mocks.insert,
        update: () => ({
          set: (patch: unknown) => {
            mocks.updateVisibility(patch);
            return {
              where: () => ({
                returning: async () => [{ handle: "joao-silva" }],
              }),
            };
          },
        }),
      }),
    select: () => ({
      from: () => ({ where: () => ({ limit: mocks.selectRows }) }),
    }),
    insert: mocks.insert,
    delete: mocks.remove,
  },
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { hidePublicProfile, savePublicProfile, setPlayerFollow } = await import(
  "@/actions/player-profile.actions"
);

const settings = {
  handle: "joao-silva",
  isPublic: true,
  city: "Lisboa",
  instagram: "",
  openToTeams: false,
  showVerifiedHistory: true,
};

const bornIn = (years: number) => [
  {
    customFields: { birthDate: `${new Date().getFullYear() - years}-01-01` },
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getSession.mockResolvedValue({
    session: {},
    user: { id: "user-1", name: "User", email: "user@example.com" },
  });
});

describe("public profile actions", () => {
  it("rejects anonymous callers", async () => {
    mocks.getSession.mockResolvedValue(null);

    const result = await setPlayerFollow({ handle: "abc", follow: true });

    expect(result).toMatchObject({ error: { code: "UNAUTHORIZED" } });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("hides an existing page without resubmitting its fields", async () => {
    mocks.selectRows.mockResolvedValue([]);
    expect(await hidePublicProfile({})).toMatchObject({
      success: true,
      data: { handle: settings.handle },
    });
    expect(mocks.updateVisibility).toHaveBeenCalledWith({
      isPublic: false,
      updatedAt: expect.any(Date),
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("does not accept another account or anonymous access when hiding a page", async () => {
    expect(await hidePublicProfile({ userId: "user-2" })).toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
    mocks.getSession.mockResolvedValue(null);
    expect(await hidePublicProfile({})).toMatchObject({
      error: { code: "UNAUTHORIZED" },
    });
    expect(mocks.updateVisibility).not.toHaveBeenCalled();
  });
  it("checks the normalized website length before storing a public profile", async () => {
    const website = `example.org/${"a".repeat(185)}`;
    expect(await savePublicProfile({ ...settings, website })).toMatchObject({
      error: { code: "VALIDATION_ERROR" },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("does not publish a minor", async () => {
    mocks.selectRows.mockResolvedValue(bornIn(15));

    const result = await savePublicProfile(settings);

    expect(result).toMatchObject({ error: { code: "UNDERAGE" } });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it.each([
    null,
    "1993",
    "1996-13-09",
  ])("requires a complete stored birth date and ignores a supplied year (%s)", async birthDate => {
    mocks.selectRows.mockResolvedValue([{ customFields: { birthDate } }]);
    const result = await savePublicProfile({ ...settings, birthYear: "1980" });
    expect(result).toMatchObject({ error: { code: "BIRTH_DATE_REQUIRED" } });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("cannot override a minor's date through publication settings", async () => {
    mocks.selectRows.mockResolvedValue(bornIn(14));
    const result = await savePublicProfile({ ...settings, birthYear: "1975" });
    expect(result).toMatchObject({ error: { code: "UNDERAGE" } });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("saves a private link without a birth date or an implicit opt-in", async () => {
    mocks.selectRows.mockResolvedValue([]);
    const values = vi.fn(() => ({
      onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
    }));
    mocks.insert.mockReturnValue({ values });
    const result = await savePublicProfile({
      ...settings,
      isPublic: false,
      openToTeams: true,
    });
    expect(result.success).toBe(true);
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        isPublic: false,
        openToTeams: true,
      }),
    );
  });
  it("allows explicit publication by an eligible owner", async () => {
    mocks.selectRows.mockResolvedValue(bornIn(23));
    const values = vi.fn(() => ({
      onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
    }));
    mocks.insert.mockReturnValue({ values });
    expect(await savePublicProfile(settings)).toMatchObject({
      success: true,
      data: { handle: settings.handle },
    });
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({ isPublic: true, userId: "user-1" }),
    );
  });

  it("does not let a user follow themselves", async () => {
    mocks.selectRows.mockResolvedValue([{ userId: "user-1", isPublic: true }]);

    const result = await setPlayerFollow({
      handle: "joao-silva",
      follow: true,
    });

    expect(result).toMatchObject({ error: { code: "CANNOT_FOLLOW_SELF" } });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("hides closed profiles from new followers", async () => {
    mocks.selectRows.mockResolvedValue([{ userId: "user-2", isPublic: false }]);

    const result = await setPlayerFollow({
      handle: "joao-silva",
      follow: true,
    });

    expect(result).toMatchObject({ error: { code: "NOT_FOUND" } });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});

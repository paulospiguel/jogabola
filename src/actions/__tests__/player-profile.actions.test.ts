import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  selectRows: vi.fn(),
  insert: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@/db/client", () => ({
  db: {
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

const { savePublicProfile, setPlayerFollow } = await import(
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

  it("does not publish a minor", async () => {
    mocks.selectRows.mockResolvedValue(bornIn(15));

    const result = await savePublicProfile(settings);

    expect(result).toMatchObject({ error: { code: "UNDERAGE" } });
    expect(mocks.insert).not.toHaveBeenCalled();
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

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getTeamAccess: vi.fn(),
  isStaffOrOwner: vi.fn(),
  isTeamArchived: vi.fn(),
  isTeamOwner: vi.fn(),
  getPresignedUploadUrl: vi.fn(),
  getR2PublicUrl: vi.fn(),
  revalidatePath: vi.fn(),
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  transaction: vi.fn(),
  discoveryFindFirst: vi.fn(),
}));

vi.mock("@/db/client", () => ({
  db: {
    select: mocks.select,
    insert: mocks.insert,
    update: mocks.update,
    delete: mocks.delete,
    transaction: mocks.transaction,
    query: {
      teamDiscoverySettings: { findFirst: mocks.discoveryFindFirst },
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/team-authz", () => ({
  getTeamAccess: mocks.getTeamAccess,
  isStaffOrOwner: mocks.isStaffOrOwner,
  isTeamArchived: mocks.isTeamArchived,
  isTeamOwner: mocks.isTeamOwner,
}));
vi.mock("@/lib/s3", () => ({
  getPresignedUploadUrl: mocks.getPresignedUploadUrl,
  getR2PublicUrl: mocks.getR2PublicUrl,
}));

const {
  createTeamCategory,
  getTeamSettings,
  requestTeamLogoUploadUrl,
  updateTeamDiscoverySettings,
  updateTeamLogo,
  updateTeamSettings,
} = await import("@/actions/team-settings.actions");

function makeValidSettingsInput(overrides: Record<string, unknown> = {}) {
  return {
    teamId: 7,
    name: "Amigos do Bairro FC",
    location: "Lisboa",
    homeGround: "Campo Municipal",
    description: "Equipa de futebol amador",
    categoryIds: [1, 2],
    discoverableForMatches: true,
    discoverableForCompetitions: true,
    matchSearchRadiusKm: 30,
    allowMatchInvites: true,
    acceptMatchRequests: true,
    discoverableForAthletes: true,
    athleteSearchRadiusKm: 15,
    acceptAthleteRequests: true,
    ...overrides,
  };
}

function mockSelectChain(result: unknown) {
  const chain = {
    from: vi.fn(() => chain),
    where: vi.fn(() => chain),
    orderBy: vi.fn(() => chain),
    limit: vi.fn(() => Promise.resolve(result)),
    // biome-ignore lint/suspicious/noThenProperty: mocks Drizzle thenable query builder
    then: (resolve: (value: unknown) => void) =>
      Promise.resolve(result).then(resolve),
  };
  return chain;
}

beforeEach(() => {
  vi.clearAllMocks();
  delete process.env.R2_PUBLIC_URL;
  mocks.isTeamArchived.mockResolvedValue(false);
  mocks.getSession.mockResolvedValue({
    session: {},
    user: { id: "user-1", name: "Capitão", email: "captain@example.com" },
  });
});

describe("team settings authorization & validation", () => {
  it("blocks non-staff athletes from reading team settings", async () => {
    mocks.getTeamAccess.mockResolvedValue({
      teamExists: true,
      isOwner: false,
      isAthlete: true,
      staff: null,
    });
    mocks.isStaffOrOwner.mockReturnValue(false);

    const res = await getTeamSettings({ teamId: 7 });

    expect(res).toEqual({ success: false, error: { code: "FORBIDDEN" } });
  });

  it("allows staff to read team settings with viewerIsOwner=false", async () => {
    mocks.getTeamAccess.mockResolvedValue({
      teamExists: true,
      isOwner: false,
      isAthlete: false,
      staff: { title: "coach", permissions: ["events.manage"] },
    });
    mocks.isStaffOrOwner.mockReturnValue(true);

    mocks.select
      .mockReturnValueOnce(
        mockSelectChain([
          {
            id: 7,
            name: "Amigos FC",
            slug: "amigos-fc",
            location: "Lisboa",
            homeGround: null,
            description: null,
            logoUrl: "https://cdn.example.com/team-logos/7/logo.png",
          },
        ]),
      )
      .mockReturnValueOnce(
        mockSelectChain([
          {
            id: 1,
            slug: "recreational",
            name: "Recreativo",
            isDefault: true,
            sortOrder: 1,
          },
          {
            id: 2,
            slug: "amateur",
            name: "Amador",
            isDefault: true,
            sortOrder: 2,
          },
          {
            id: 3,
            slug: "veterans",
            name: "Veteranos",
            isDefault: true,
            sortOrder: 3,
          },
        ]),
      )
      .mockReturnValueOnce(mockSelectChain([{ categoryId: 2 }]));

    mocks.discoveryFindFirst.mockResolvedValue(undefined);

    const res = await getTeamSettings({ teamId: 7 });

    expect(res.success).toBe(true);
    if (!res.success) return;
    expect(res.data.viewerIsOwner).toBe(false);
    expect(res.data.selectedCategoryIds).toEqual([2]);
    expect(res.data.discovery.matchSearchRadiusKm).toBe(25);
    expect(res.data.discovery.athleteSearchRadiusKm).toBe(15);
    expect(res.data.team.logoUrl).toBe(
      "https://cdn.example.com/team-logos/7/logo.png",
    );
  });

  it("rejects updateTeamSettings when caller is not the team owner", async () => {
    mocks.isTeamOwner.mockResolvedValue(false);

    const res = await updateTeamSettings(makeValidSettingsInput());

    expect(res).toEqual({ success: false, error: { code: "FORBIDDEN" } });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects out-of-range match or athlete search radii", async () => {
    const tooSmall = await updateTeamSettings(
      makeValidSettingsInput({ matchSearchRadiusKm: 0 }),
    );
    const tooLarge = await updateTeamSettings(
      makeValidSettingsInput({ athleteSearchRadiusKm: 500 }),
    );

    expect(tooSmall.success).toBe(false);
    expect(tooLarge.success).toBe(false);
    expect(mocks.isTeamOwner).not.toHaveBeenCalled();
  });

  it("rejects unknown category IDs on save", async () => {
    mocks.isTeamOwner.mockResolvedValue(true);
    mocks.select
      .mockReturnValueOnce(mockSelectChain([]))
      .mockReturnValueOnce(
        mockSelectChain([{ id: 1, name: "Recreativo", sortOrder: 1 }]),
      );

    const res = await updateTeamSettings(
      makeValidSettingsInput({ categoryIds: [1, 999] }),
    );

    expect(res).toEqual({
      success: false,
      error: { code: "INVALID_CATEGORY" },
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("persists identity, multi-categories, and discovery settings for the owner", async () => {
    mocks.isTeamOwner.mockResolvedValue(true);
    mocks.select.mockReturnValueOnce(mockSelectChain([])).mockReturnValueOnce(
      mockSelectChain([
        { id: 1, name: "Recreativo", sortOrder: 1 },
        { id: 2, name: "Amador", sortOrder: 2 },
      ]),
    );

    const txUpdateSet = vi.fn(() => ({
      where: vi.fn(() => ({
        returning: vi.fn().mockResolvedValue([
          {
            id: 7,
            name: "Amigos do Bairro FC",
            slug: "amigos-fc",
            location: "Lisboa",
            homeGround: "Campo Municipal",
            description: "Equipa de futebol amador",
            logoUrl: null,
          },
        ]),
      })),
    }));
    const txDeleteWhere = vi.fn().mockResolvedValue(undefined);
    const txInsertValues = vi.fn(() => ({
      onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
    }));

    mocks.transaction.mockImplementation(async callback =>
      callback({
        update: vi.fn(() => ({ set: txUpdateSet })),
        delete: vi.fn(() => ({ where: txDeleteWhere })),
        insert: vi.fn(() => ({ values: txInsertValues })),
      }),
    );

    const res = await updateTeamSettings(makeValidSettingsInput());

    expect(res.success).toBe(true);
    expect(txUpdateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Amigos do Bairro FC",
        category: "Recreativo, Amador",
      }),
    );
    expect(txInsertValues).toHaveBeenCalledWith([
      { teamId: 7, categoryId: 1 },
      { teamId: 7, categoryId: 2 },
    ]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/arena/team");
  });
});

describe("team categories creation", () => {
  it("returns existing category when name already exists (case-insensitive)", async () => {
    const existing = {
      id: 2,
      slug: "amateur",
      name: "Amador",
      isDefault: true,
      sortOrder: 2,
    };
    mocks.select.mockReturnValueOnce(mockSelectChain([existing]));

    const res = await createTeamCategory({ name: "  amador " });

    expect(res).toEqual({ success: true, data: existing });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("creates a new custom category when not found", async () => {
    const created = {
      id: 4,
      slug: "sub-23",
      name: "Sub-23",
      isDefault: false,
      sortOrder: 100,
    };
    mocks.select
      .mockReturnValueOnce(mockSelectChain([]))
      .mockReturnValueOnce(mockSelectChain([]));
    mocks.insert.mockReturnValueOnce({
      values: vi.fn(() => ({
        returning: vi.fn().mockResolvedValue([created]),
      })),
    });

    const res = await createTeamCategory({ name: "Sub-23" });

    expect(res).toEqual({ success: true, data: created });
  });
});

describe("team logo upload & persistence", () => {
  it("rejects logo presign for non-owner", async () => {
    mocks.isTeamOwner.mockResolvedValue(false);

    const res = await requestTeamLogoUploadUrl({
      teamId: 7,
      contentType: "image/png",
      sizeBytes: 120_000,
    });

    expect(res).toEqual({ success: false, error: { code: "FORBIDDEN" } });
  });

  it("rejects SVG and oversized files on logo presign", async () => {
    mocks.isTeamOwner.mockResolvedValue(true);

    const svgRes = await requestTeamLogoUploadUrl({
      teamId: 7,
      contentType: "image/svg+xml",
      sizeBytes: 10_000,
    });
    const bigRes = await requestTeamLogoUploadUrl({
      teamId: 7,
      contentType: "image/png",
      sizeBytes: 3 * 1024 * 1024,
    });

    expect(svgRes).toEqual({
      success: false,
      error: { code: "INVALID_FILE_TYPE" },
    });
    expect(bigRes).toEqual({
      success: false,
      error: { code: "FILE_TOO_LARGE" },
    });
  });

  it("returns presigned PUT URL under team-logos/{teamId}/", async () => {
    mocks.isTeamOwner.mockResolvedValue(true);
    mocks.getPresignedUploadUrl.mockResolvedValue("https://r2.upload/signed");
    mocks.getR2PublicUrl.mockImplementation(
      (key: string) => `https://cdn.example.com/${key}`,
    );

    const res = await requestTeamLogoUploadUrl({
      teamId: 7,
      contentType: "image/webp",
      sizeBytes: 250_000,
    });

    expect(res.success).toBe(true);
    if (!res.success) return;
    expect(res.data.key).toMatch(/^team-logos\/7\/.+\.webp$/);
    expect(res.data.uploadUrl).toBe("https://r2.upload/signed");
  });

  it("rejects unsafe or wrong-team logo URLs when R2_PUBLIC_URL is set", async () => {
    process.env.R2_PUBLIC_URL = "https://cdn.example.com";
    mocks.isTeamOwner.mockResolvedValue(true);

    const jsUrl = await updateTeamLogo({
      teamId: 7,
      logoUrl: "javascript:alert(1)",
    });
    const otherTeamUrl = await updateTeamLogo({
      teamId: 7,
      logoUrl: "https://cdn.example.com/team-logos/99/logo.png",
    });

    expect(jsUrl).toEqual({
      success: false,
      error: { code: "INVALID_LOGO_URL" },
    });
    expect(otherTeamUrl).toEqual({
      success: false,
      error: { code: "INVALID_LOGO_URL" },
    });
  });

  it("persists discovery settings via updateTeamDiscoverySettings and blocks archived teams", async () => {
    mocks.isTeamOwner.mockResolvedValue(true);
    mocks.isTeamArchived.mockResolvedValueOnce(true);

    const archivedRes = await updateTeamDiscoverySettings({
      teamId: 7,
      discoverableForMatches: true,
      discoverableForCompetitions: false,
      matchSearchRadiusKm: 40,
      allowMatchInvites: true,
      acceptMatchRequests: true,
      discoverableForAthletes: true,
      athleteSearchRadiusKm: 20,
      acceptAthleteRequests: true,
    });
    expect(archivedRes).toEqual({
      success: false,
      error: { code: "TEAM_ARCHIVED" },
    });

    mocks.isTeamArchived.mockResolvedValueOnce(false);
    const onConflictDoUpdate = vi.fn().mockResolvedValue(undefined);
    const values = vi.fn(() => ({ onConflictDoUpdate }));
    mocks.insert.mockReturnValueOnce({ values });

    const okRes = await updateTeamDiscoverySettings({
      teamId: 7,
      discoverableForMatches: true,
      discoverableForCompetitions: false,
      matchSearchRadiusKm: 40,
      allowMatchInvites: true,
      acceptMatchRequests: true,
      discoverableForAthletes: true,
      athleteSearchRadiusKm: 20,
      acceptAthleteRequests: true,
    });
    expect(okRes.success).toBe(true);
    expect(onConflictDoUpdate).toHaveBeenCalledTimes(1);
  });

  it("saves valid team logo URL and supports clearing logo with null", async () => {
    process.env.R2_PUBLIC_URL = "https://cdn.example.com";
    mocks.isTeamOwner.mockResolvedValue(true);

    const makeUpdate = (logoUrl: string | null) => ({
      set: vi.fn(() => ({
        where: vi.fn(() => ({
          returning: vi.fn().mockResolvedValue([{ id: 7, logoUrl }]),
        })),
      })),
    });

    mocks.update
      .mockReturnValueOnce(
        makeUpdate("https://cdn.example.com/team-logos/7/abc.png"),
      )
      .mockReturnValueOnce(makeUpdate(null));

    const saveRes = await updateTeamLogo({
      teamId: 7,
      logoUrl: "https://cdn.example.com/team-logos/7/abc.png",
    });
    const clearRes = await updateTeamLogo({ teamId: 7, logoUrl: null });

    expect(saveRes).toEqual({
      success: true,
      data: { id: 7, logoUrl: "https://cdn.example.com/team-logos/7/abc.png" },
    });
    expect(clearRes).toEqual({
      success: true,
      data: { id: 7, logoUrl: null },
    });
  });
});

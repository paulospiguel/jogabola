import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isSafeProfileImageInput } from "@/schemas/profile.schema";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  currentImage: null as string | null,
  currentUserFound: true,
  updatedUserRow: {
    id: "user-1",
    name: "Jogador Teste",
    email: "user@example.com",
    emailVerified: true,
    image: null as string | null,
    role: "athlete",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  },
  updateSet: vi.fn(),
  metadata: vi.fn(),
  visibility: vi.fn(),
  previousDate: "1997-08-03" as string | null,
  revalidatePath: vi.fn(),
}));

vi.mock("@/db/client", () => {
  const tx = {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: () =>
            Object.assign(
              [{ customFields: { birthDate: mocks.previousDate } }],
              {
                for: async () =>
                  mocks.currentUserFound ? [{ image: mocks.currentImage }] : [],
              },
            ),
        })),
      })),
    })),
    update: vi.fn(() => ({
      set: vi.fn((patch: { image?: string | null; name: string }) => {
        if ("isPublic" in patch) {
          mocks.visibility(patch);
          return { where: vi.fn().mockResolvedValue(undefined) };
        }
        mocks.updateSet(patch);
        return {
          where: vi.fn(() => ({
            returning: vi.fn(async () => [
              {
                ...mocks.updatedUserRow,
                name: patch.name,
                image:
                  patch.image !== undefined ? patch.image : mocks.currentImage,
              },
            ]),
          })),
        };
      }),
    })),
    insert: vi.fn(() => ({
      values: vi.fn(row => {
        mocks.metadata(row.customFields);
        return {
          onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
        };
      }),
    })),
  };
  return {
    db: { transaction: (fn: (client: typeof tx) => unknown) => fn(tx) },
  };
});
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/s3", () => ({
  getPresignedUploadUrl: vi.fn(),
  getR2PublicUrl: vi.fn(),
}));

const { updateUserProfile } = await import("@/actions/profile.actions");

const ORIGINAL_NODE_ENV = process.env.NODE_ENV;
const ORIGINAL_R2_PUBLIC_URL = process.env.R2_PUBLIC_URL;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.currentUserFound = true;
  mocks.previousDate = "1997-08-03";
  mocks.currentImage = null;
  mocks.getSession.mockResolvedValue({
    session: {},
    user: { id: "user-1", name: "Jogador Teste", email: "user@example.com" },
  });
  vi.stubEnv("NODE_ENV", "test");
  delete process.env.R2_PUBLIC_URL;
});

afterEach(() => {
  vi.unstubAllEnvs();
  if (ORIGINAL_NODE_ENV !== undefined) {
    vi.stubEnv("NODE_ENV", ORIGINAL_NODE_ENV);
  }
  if (ORIGINAL_R2_PUBLIC_URL !== undefined) {
    process.env.R2_PUBLIC_URL = ORIGINAL_R2_PUBLIC_URL;
  } else {
    delete process.env.R2_PUBLIC_URL;
  }
});

describe("isSafeProfileImageInput (QA-036)", () => {
  it("rejects http://, protocol-relative //, SVG data URLs, path traversal, and empty strings", () => {
    expect(isSafeProfileImageInput("http://example.com/avatar.png")).toBe(
      false,
    );
    expect(isSafeProfileImageInput("//evil.example/avatar.png")).toBe(false);
    expect(
      isSafeProfileImageInput("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="),
    ).toBe(false);
    expect(isSafeProfileImageInput("/avatars/../secret.png")).toBe(false);
    expect(isSafeProfileImageInput("")).toBe(false);
    expect(isSafeProfileImageInput("   ")).toBe(false);
  });

  it("accepts internal /avatars/... paths, valid https:// URLs, and jpeg/png/webp data URLs", () => {
    expect(isSafeProfileImageInput("/avatars/default-01.png")).toBe(true);
    expect(
      isSafeProfileImageInput("https://cdn.jogabola.pt/avatars/user-1/a.webp"),
    ).toBe(true);
    expect(
      isSafeProfileImageInput("data:image/jpeg;base64,/9j/4AAQSkZJRg=="),
    ).toBe(true);
    expect(
      isSafeProfileImageInput(
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAE=",
      ),
    ).toBe(true);
    expect(
      isSafeProfileImageInput("data:image/webp;base64,UklGRh4AAABXRUJQVlA4"),
    ).toBe(true);
  });
});

describe("updateUserProfile server-side image validation (QA-036)", () => {
  it("rejects http:// image URLs at schema boundary", async () => {
    const res = await updateUserProfile({
      name: "Jogador Teste",
      image: "http://example.com/a.png",
    });

    expect(res).toEqual({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        fieldErrors: { image: ["VALIDATION_IMAGE_URL_INVALID"] },
      },
    });
    expect(mocks.updateSet).not.toHaveBeenCalled();
  });

  it("rejects data:image/svg+xml at schema boundary", async () => {
    const res = await updateUserProfile({
      name: "Jogador Teste",
      image: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
    });

    expect(res).toEqual({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        fieldErrors: { image: ["VALIDATION_IMAGE_URL_INVALID"] },
      },
    });
    expect(mocks.updateSet).not.toHaveBeenCalled();
  });

  it("rejects arbitrary external https:// hosts on the server", async () => {
    process.env.R2_PUBLIC_URL = "https://cdn.jogabola.pt";

    const res = await updateUserProfile({
      name: "Jogador Teste",
      image: "https://evil.example/x.png",
    });

    expect(res).toEqual({
      success: false,
      error: { code: "VALIDATION_IMAGE_URL_INVALID" },
    });
    expect(mocks.updateSet).not.toHaveBeenCalled();
  });

  it("accepts internal /avatars/... paths", async () => {
    const res = await updateUserProfile({
      name: "Jogador Teste",
      image: "/avatars/preset-02.png",
    });

    expect(res.success).toBe(true);
    expect(mocks.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({ image: "/avatars/preset-02.png" }),
    );
  });

  it("accepts the caller's own R2_PUBLIC_URL avatar path and rejects another user's path", async () => {
    process.env.R2_PUBLIC_URL = "https://cdn.jogabola.pt";

    const ownRes = await updateUserProfile({
      name: "Jogador Teste",
      image: "https://cdn.jogabola.pt/avatars/user-1/avatar.webp",
    });
    expect(ownRes.success).toBe(true);

    const otherRes = await updateUserProfile({
      name: "Jogador Teste",
      image: "https://cdn.jogabola.pt/avatars/user-2/avatar.webp",
    });
    expect(otherRes).toEqual({
      success: false,
      error: { code: "VALIDATION_IMAGE_URL_INVALID" },
    });
  });

  it("keeps accepting an unchanged persisted image (e.g. OAuth profile photo) when editing name or bio", async () => {
    mocks.currentImage = "https://oauth.custom.example/u/12345.jpg";

    const res = await updateUserProfile({
      name: "Novo Nome",
      bio: "Médio centro",
      image: "https://oauth.custom.example/u/12345.jpg",
    });

    expect(res.success).toBe(true);
    expect(mocks.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Novo Nome",
        image: "https://oauth.custom.example/u/12345.jpg",
      }),
    );
  });

  it("allows data:image/jpeg;base64 in dev/without R2, but rejects it in production when R2 is configured", async () => {
    const dataUrl = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";

    const devRes = await updateUserProfile({
      name: "Jogador Teste",
      image: dataUrl,
    });
    expect(devRes.success).toBe(true);

    vi.stubEnv("NODE_ENV", "production");
    process.env.R2_PUBLIC_URL = "https://cdn.jogabola.pt";

    const prodWithR2Res = await updateUserProfile({
      name: "Jogador Teste",
      image: dataUrl,
    });
    expect(prodWithR2Res).toEqual({
      success: false,
      error: { code: "VALIDATION_IMAGE_URL_INVALID" },
    });
  });
});

describe("personal profile and public visibility", () => {
  it("preserves a stored date when the caller edits another field", async () => {
    const result = await updateUserProfile({
      name: "Test Player",
      birthDate: undefined,
    });
    expect(result.success).toBe(true);
    expect(mocks.metadata.mock.calls[0][0]).not.toHaveProperty("birthDate");
    expect(mocks.visibility).not.toHaveBeenCalled();
  });
  it.each([
    "",
    `${new Date().getFullYear() - 14}-01-01`,
  ])("closes publication when eligibility is lost (%s)", async birthDate => {
    const result = await updateUserProfile({ name: "Test Player", birthDate });
    expect(result.success).toBe(true);
    expect(mocks.visibility).toHaveBeenCalledWith(
      expect.objectContaining({ isPublic: false }),
    );
    expect(mocks.metadata).toHaveBeenCalledWith(
      expect.objectContaining({ birthDate: birthDate || null }),
    );
  });
  it("does not restore old publication on completing an ambiguous date", async () => {
    mocks.previousDate = "1997";
    await updateUserProfile({ name: "Test Player", birthDate: "1997-04-04" });
    expect(mocks.visibility).toHaveBeenCalledWith(
      expect.objectContaining({ isPublic: false }),
    );
  });
  it("rejects calendar dates that do not exist before writing anything", async () => {
    const result = await updateUserProfile({
      name: "Test Player",
      birthDate: "1997-02-29",
    });
    expect(result.success).toBe(false);
    expect(mocks.updateSet).not.toHaveBeenCalled();
  });
});

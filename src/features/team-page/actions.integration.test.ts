import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { expect, it, vi } from "vitest";
import { defaultKit, initialPage } from "./model";

const identity = vi.hoisted(() => ({ id: "" }));
vi.mock("@/lib/action-helpers", () => ({ getAuthUser: async () => identity }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("server-only", () => ({}));

// Only enable with an explicitly designated disposable loopback database.
const url = process.env.DATABASE_URL;
const enabled =
  process.env.TEAM_PAGE_DISPOSABLE === "1" &&
  url &&
  new URL(url).hostname === "127.0.0.1";
it.skipIf(!enabled)(
  "enforces ownership, draft isolation, version conflicts, archival and withdrawal",
  async () => {
    const { db } = await import("@/db/client");
    const { user, teams, teamPages } = await import("@/db/schema");
    const { saveTeamPage } = await import("./actions");
    const { publishedTeam } = await import("./data");
    const id = randomUUID();
    const slug = `team-test-${id}`;
    await db
      .insert(user)
      .values({ id, email: `${id}@example.test`, name: slug });
    try {
      const [team] = await db
        .insert(teams)
        .values({ name: slug, slug, ownerId: id })
        .returning();
      const page = initialPage("A");
      page.pattern = "checks";
      page.kit = {
        ...defaultKit,
        sleeves: "longSleeves",
        collar: "polo",
        contrastSleeves: true,
        shoulderStripes: true,
      };
      const input = { teamId: team.id, mode: "publish", revision: 0, page };
      identity.id = "other";
      expect(await saveTeamPage(input)).toHaveProperty("error");
      expect(await publishedTeam(slug)).toBeNull();
      identity.id = id;
      expect(await saveTeamPage({ ...input, mode: "save" })).toEqual({
        revision: 1,
      });
      expect(await publishedTeam(slug)).toBeNull();
      const results = await Promise.all(
        [1, 2].map(() => saveTeamPage({ ...input, revision: 1 })),
      );
      expect(results.filter(x => x.revision === 2)).toHaveLength(1);
      expect(results.filter(x => x.error === "conflict")).toHaveLength(1);
      expect(
        await saveTeamPage({
          ...input,
          mode: "save",
          revision: 2,
          page: initialPage("B"),
        }),
      ).toEqual({ revision: 3 });
      expect((await publishedTeam(slug))?.page).toMatchObject({
        bio: "A",
        pattern: "checks",
        kit: page.kit,
      });
      await db
        .update(teams)
        .set({ archivedAt: new Date() })
        .where(eq(teams.id, team.id));
      expect(await publishedTeam(slug)).toBeNull();
      expect(await saveTeamPage({ ...input, revision: 3 })).toHaveProperty(
        "error",
      );
      await db
        .update(teams)
        .set({ archivedAt: null })
        .where(eq(teams.id, team.id));
      expect(
        await saveTeamPage({ teamId: team.id, mode: "withdraw", revision: 3 }),
      ).toEqual({ revision: 4 });
      expect(await publishedTeam(slug)).toBeNull();
      const [stored] = await db
        .select()
        .from(teamPages)
        .where(eq(teamPages.teamId, team.id));
      expect(stored.draft).toMatchObject({ bio: "B" });
    } finally {
      await db.delete(teams).where(eq(teams.slug, slug));
      await db.delete(user).where(eq(user.id, id));
    }
  },
);

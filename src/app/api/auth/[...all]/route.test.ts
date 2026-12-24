import { afterEach, expect, it, vi } from "vitest";

const { failure } = vi.hoisted(() => ({
  failure:
    'Failed query: insert into "verification"\nparams: user@example.com,123456:0',
}));

vi.mock("@/lib/auth", async () => {
  const { betterAuth } = await import("better-auth");
  const { createAuthEndpoint } = await import("better-auth/api");
  return {
    auth: betterAuth({
      baseURL: "http://localhost",
      secret: "synthetic-secret-with-more-than-32-characters",
      onAPIError: { throw: true },
      plugins: [
        {
          id: "failing",
          endpoints: {
            fail: createAuthEndpoint("/fail", { method: "GET" }, async () => {
              throw new Error(failure);
            }),
          },
        },
      ],
    }),
  };
});

afterEach(() => vi.restoreAllMocks());

it("answers 500 without printing the failed query values", async () => {
  const output: unknown[] = [];
  for (const level of ["error", "warn", "log", "info"] as const)
    vi.spyOn(console, level).mockImplementation((...args) => {
      output.push(
        ...args.map(arg => (arg instanceof Error ? arg.message : arg)),
      );
    });
  const { GET } = await import("./route");

  const response = await GET(new Request("http://localhost/api/auth/fail"));

  expect(response.status).toBe(500);
  expect(await response.text()).toBe("");
  expect(output).toContain("[auth] request failed");
  expect(JSON.stringify(output)).not.toMatch(/123456|user@example/);
});

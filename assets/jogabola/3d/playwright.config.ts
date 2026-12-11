import { defineConfig, devices } from "@playwright/test";

const chromium = process.env.AVATAR_CHROMIUM_BIN;
const port = 4179;
const url = `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: url,
    launchOptions: {
      ...(chromium && { executablePath: chromium }),
      args: ["--enable-unsafe-swiftshader"],
    },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" },
    },
  ],
  webServer: {
    command: `node_modules/.bin/vite --host 127.0.0.1 --port ${port} --strictPort`,
    url,
    reuseExistingServer: true,
  },
});

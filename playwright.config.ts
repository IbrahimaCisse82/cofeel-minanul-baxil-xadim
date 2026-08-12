import { defineConfig, devices } from "@playwright/test";

// Certains environnements CI/sandbox n'embarquent pas les dépendances système
// du Chromium fourni par Playwright. On autorise alors un binaire externe via
// PLAYWRIGHT_CHROMIUM_PATH (ex: chromium système).
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: "./e2e",
  timeout: 60000,
  retries: 1,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: process.env.PLAYWRIGHT_TEST_BASE_URL || "http://localhost:8080",
    screenshot: "only-on-failure",
    trace: "on-first-retry",
    launchOptions: {
      executablePath,
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    },
  },
  webServer: undefined,
});

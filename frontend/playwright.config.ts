import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { defineConfig } from "@playwright/test";

const python =
  process.env.E2E_PYTHON ??
  (process.platform === "win32" ? ".venv\\Scripts\\python.exe" : ".venv/bin/python");

// Shared with the test workers, which load this file again.
process.env.E2E_DIR ??= mkdtempSync(path.join(tmpdir(), "tenderradar-e2e-"));
const mailPath = path.join(process.env.E2E_DIR, "mail").replaceAll("\\", "/");

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 }, // Slow machines, including CI, can need over 5 seconds to log in.
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: "http://localhost:3000",
    channel: "chrome", // Uses the installed browser, so nothing is downloaded.
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "main", testIgnore: /organizations/ },
    // Publishes a listing, which would change the counts the other tests look at.
    { name: "publishing", testMatch: /organizations/, dependencies: ["main"] },
  ],
  // Stop the development servers first: these use the same ports.
  webServer: [
    {
      // Creates a temporary database, loads the fixture, and never touches development data.
      command: `${python} manage.py testserver --noinput --addrport 8000 e2e/fixture.json`,
      cwd: "../backend",
      url: "http://127.0.0.1:8000/api/v1/health",
      env: {
        DEBUG: "true",
        REDIS_URL: "",
        TEST_DATABASE_NAME: "tenderradar_e2e",
        MEDIA_ROOT: path.join(process.env.E2E_DIR, "media"),
        EMAIL_URL: `filemail:///${mailPath.replace(/^\//, "")}`,
      },
    },
    {
      command: "npm run build && npm run start",
      url: "http://localhost:3000/login",
      timeout: 180_000,
    },
  ],
});

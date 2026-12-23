import { expect, type Page, test } from "@playwright/test";
import { FIXTURE_PASSWORD, logIn } from "./helpers";

const EMAIL = "member@example.com";

// These share one account, which the last test deletes.
test.describe.configure({ mode: "serial" });

async function start(page: Page, path: string) {
  await page.goto(`/login?next=${encodeURIComponent(path)}`);
  await logIn(page, EMAIL, FIXTURE_PASSWORD);
  await expect(page).toHaveURL(path);
}

test("save from a listing after logging in", async ({ page }) => {
  await page.goto("/opportunities/e2e-900");
  await page.getByRole("link", { name: "Log in to save" }).click();
  // The view is recorded as soon as the page loads, so listen before logging in.
  const viewed = page.waitForResponse(/\/me\/viewed\//);
  await logIn(page, EMAIL, FIXTURE_PASSWORD);
  await expect(page).toHaveURL("/opportunities/e2e-900");
  await page.getByRole("button", { name: "Save and get reminders" }).click();
  await expect(page.getByRole("link", { name: "saved opportunities" })).toBeVisible();
  await viewed;

  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "1 Saved" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recently viewed" })).toBeVisible();
  await page.goto("/dashboard/saved");
  await page.getByRole("link", { name: "E2E road repair tender" }).click();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByRole("button", { name: "Save and get reminders" })).toBeVisible();
});

test("interests drive recommendations, and settings are kept", async ({ page }) => {
  await start(page, "/dashboard");
  await expect(page.getByText("Tell us what you are looking for")).toBeVisible();
  await page.getByRole("link", { name: "Choose your interests" }).click();
  await page.getByRole("checkbox", { name: "Job", exact: true }).check();
  await page.getByRole("button", { name: "Save interests" }).click();
  await expect(page.getByText("Your interests are saved")).toBeVisible();
  await page.getByLabel("New matches for your alerts").selectOption("in_app");
  await page.getByRole("button", { name: "Save notification settings" }).click();
  await expect(page.getByText("Your notification settings are saved")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Job", exact: true })).toBeChecked();
  await expect(page.getByLabel("New matches for your alerts")).toHaveValue("in_app");

  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "E2E NGO field officer job" })).toBeVisible();
});

test("turn a search into an alert, pause it and delete it", async ({ page }) => {
  await start(page, "/opportunities?kind=job&organization_type=ngo");
  await page.getByRole("link", { name: "Get alerts for this search" }).click();
  await expect(page.getByLabel("Name of the alert")).toHaveValue("Job, NGO");
  await page.getByLabel("How often").selectOption("weekly");
  await page.getByRole("button", { name: "Create alert" }).click();
  await expect(page).toHaveURL("/dashboard/alerts");
  await expect(page.getByText("Checked every Monday")).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Paused")).toBeVisible();
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("You have no alerts")).toBeVisible();
});

test("personal pages fit a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page, "/dashboard");
  for (const path of [
    "/dashboard",
    "/dashboard/saved",
    "/dashboard/alerts/new",
    "/dashboard/notifications",
    "/dashboard/preferences",
    "/organization",
    "/organizations",
    "/organizations/e2e-lake-trust",
    "/account",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("download data, then delete the account", async ({ page }) => {
  await start(page, "/account");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download your data" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.json$/);

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByLabel("Your password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Delete account" }).click();
  await expect(page.getByLabel("Your password", { exact: true })).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Your password", { exact: true }).fill(FIXTURE_PASSWORD);
  await page.getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/login");
  await logIn(page, EMAIL, FIXTURE_PASSWORD);
  await expect(page.getByRole("alert").filter({ hasText: /\w/ })).toBeVisible();
});

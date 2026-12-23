import { expect, test } from "@playwright/test";

test("home page shows live counts and searches", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Scholarship 22 open" })).toBeVisible();
  await expect(page.getByText("Nothing closes in the next 14 days.")).toBeVisible();
  await page.getByLabel("Search by keyword or organization").fill("roads");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/\/opportunities\?q=roads/);
  await expect(page.getByText("1 opportunity", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "E2E road repair tender" })).toBeVisible();
});

test("filters combine, survive in the form, and can be cleared", async ({ page }) => {
  await page.goto("/opportunities");
  await expect(page.getByText("24 opportunities")).toBeVisible();
  await page.getByLabel("Type").selectOption("job");
  await page.getByLabel("Published by").selectOption("ngo");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("1 opportunity", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Type")).toHaveValue("job");

  await page.getByLabel("Published by").selectOption("government");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Nothing matches these filters")).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.getByText("24 opportunities")).toBeVisible();
  await expect(page.getByLabel("Type")).toHaveValue("");
});

test("kind pages are preset, and closed listings are opt-in", async ({ page }) => {
  await page.goto("/tenders");
  await expect(page.getByText("1 opportunity", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Type")).toHaveCount(0);
  await page.getByText("More filters").click();
  await page.getByLabel("Include closed").check();
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/\/tenders\?/);
  await expect(page.getByRole("link", { name: "E2E closed tender" })).toBeVisible();
});

test("pagination keeps filters", async ({ page }) => {
  await page.goto("/opportunities?kind=scholarship");
  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await expect(page.getByText("22 opportunities")).toBeVisible();
  await expect(page.locator("main li h2")).toHaveCount(2);
});

test("invalid filters in the address are explained", async ({ page }) => {
  for (const query of ["kind=lottery", "page=99", "page=abc"]) {
    await page.goto(`/opportunities?${query}`);
    await expect(page.getByText("does not exist")).toBeVisible();
  }
});

test("detail page shows facts and says what is missing", async ({ page }) => {
  await page.goto("/opportunities/e2e-900");
  await expect(page).toHaveTitle(/E2E road repair tender/);
  await expect(page.getByText("RWF 3,000,000")).toBeVisible();
  await expect(page.getByText("15 January 2099, 10:00 Kigali time")).toBeVisible();
  await expect(page.getByText("Not stated in the notice").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Open original notice/ })).toHaveAttribute(
    "href",
    "https://example.com/notice",
  );
});

test("closed, hidden and unknown listings", async ({ page }) => {
  await page.goto("/opportunities/e2e-902");
  await expect(page.getByText("This opportunity is closed")).toBeVisible();
  for (const slug of ["e2e-904", "nope"]) {
    await page.goto(`/opportunities/${slug}`);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    // Next.js streams this page with status 200 and keeps it out of search engines this way.
    await expect(page.locator('meta[name="robots"][content="noindex"]').first()).toBeAttached();
  }
});

test("administrator publishes a listing with a document", async ({ page }) => {
  await page.goto("http://localhost:8000/admin/");
  await page.getByLabel("Email").fill("admin@example.com");
  await page.getByLabel("Password").fill("e2e-admin-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.goto("http://localhost:8000/admin/opportunities/opportunity/903/change/");
  await page.locator('input[type="file"]').first().setInputFiles({
    name: "Terms.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.7 e2e"),
  });
  await page.getByRole("button", { name: "Save and publish" }).click();
  await expect(page.getByText("is now published")).toBeVisible();

  await page.goto("/opportunities/e2e-903");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: /Terms\.pdf/ }).click();
  expect((await download).suggestedFilename()).toBe("Terms.pdf");
});

test("contact form", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel("Name").fill("E2E Visitor");
  await page.getByLabel("Email address").fill("visitor@example.com");
  await page.getByLabel("Message").fill("A question");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("We received your message")).toBeVisible();
});

test("pages fit a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/", "/opportunities", "/opportunities/e2e-900", "/contact", "/register"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

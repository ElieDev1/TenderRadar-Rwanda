import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";

const PASSWORD = "umuganda-kigali-42";
const NEW_PASSWORD = "different-lake-kivu-7";

/** The link most recently emailed to this address. */
function emailedLink(address: string, page: string) {
  const folder = path.join(process.env.E2E_DIR!, "mail");
  const mails = readdirSync(folder)
    .sort()
    .map((name) => readFileSync(path.join(folder, name), "utf8"))
    .flatMap((log) => log.split(/^-{70,}$/m))
    .filter((mail) => mail.includes(`To: ${address}`) && mail.includes(page));
  const link = mails.at(-1)?.match(/http:\S+\?\S+/)?.[0];
  if (!link) throw new Error(`No ${page} email for ${address}`);
  return link;
}

async function logIn(page: Page, email: string, password: string) {
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

test("register, confirm, log in, change password, log out, reset", async ({ page, context }) => {
  const email = `e2e-${Date.now()}@example.com`;

  await page.goto("/register");
  await page.getByLabel("Full name").fill("Aline Uwase");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("1234567890");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("too common")).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();

  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount/);
  await logIn(page, email, PASSWORD);
  await expect(page.getByText("Confirm your email address before")).toBeVisible();

  await page.goto(emailedLink(email, "/verify-email"));
  await page.getByRole("button", { name: "Confirm email address" }).click();
  await expect(page.getByText("Your email address is confirmed")).toBeVisible();

  await page.goto("/login?next=//evil.example/");
  await logIn(page, email, PASSWORD);
  await expect(page).toHaveURL("/account");
  const cookie = (await context.cookies()).find(({ name }) => name === "tr_session");
  expect(cookie?.httpOnly).toBe(true);

  await page.getByLabel("Current password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("New password", { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Your password is changed")).toBeVisible();
  await page.reload();
  await expect(page.getByText(email)).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();

  await page.goto("/forgot-password");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  const link = emailedLink(email, "/reset-password");
  await page.goto(link);
  await page.getByLabel("New password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("Your password is changed")).toBeVisible();

  await page.goto(link);
  await page.getByLabel("New password", { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("already used")).toBeVisible();
});

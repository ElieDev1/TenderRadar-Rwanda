import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";

/** Password of every account in backend/e2e/fixture.json. */
export const FIXTURE_PASSWORD = "e2e-admin-password";

/** The link most recently emailed to this address. */
export function emailedLink(address: string, page: string) {
  const folder = path.join(process.env.E2E_DIR!, "mail");
  const mails = readdirSync(folder)
    .sort()
    .map((name) => readFileSync(path.join(folder, name), "utf8"))
    .flatMap((log) => log.split(/^-{70,}$/m))
    .filter((mail) => mail.includes(`To: ${address}`) && mail.includes(page));
  const link = mails.at(-1)?.match(/http:[^\s>]+\?[^\s>]+/)?.[0];
  if (!link) throw new Error(`No ${page} email for ${address}`);
  return link;
}

export async function logIn(page: Page, email: string, password: string) {
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

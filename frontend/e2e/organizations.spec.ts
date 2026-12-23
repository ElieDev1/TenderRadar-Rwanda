import { expect, test } from "@playwright/test";
import { emailedLink, FIXTURE_PASSWORD, logIn } from "./helpers";

test("an organization submits, an administrator publishes, a colleague joins", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  // Next.js keeps the previous page in the document, hidden, after a client navigation.
  const field = (label: string) => page.getByLabel(label).filter({ visible: true });
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/login?next=/organization");
  await logIn(page, "publisher@example.com", FIXTURE_PASSWORD);
  await field("Official name").fill("E2E Kivu Cooperative");
  await field("Type").selectOption("ngo");
  await page.getByRole("button", { name: "Add organization" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("E2E Kivu Cooperative");
  const organizationUrl = page.url();

  await field("Website").fill("https://kivu.example.com");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("The profile is saved")).toBeVisible();

  await page.getByRole("link", { name: "New opportunity" }).click();
  await field("Title").fill("E2E solar pump grant");
  await field("Type").selectOption("grant");
  await field("Description").fill("Pumps for farmers.");
  await field("Deadline").fill("2098-03-01");
  await field("Closing time in Kigali").fill("17:00");
  await field("Lowest value").fill("500");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Add the currency of the value")).toBeVisible();
  await expect(field("Description")).toHaveValue("Pumps for farmers.");
  await field("Currency").fill("usd");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Only your organization can see this")).toBeVisible();
  await expect(field("Closing time in Kigali")).toHaveValue("17:00");
  const submissionUrl = page.url();

  const pdf = (megabytes: number) => ({
    name: "Guide.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.concat([Buffer.from("%PDF-1.7 "), Buffer.alloc(megabytes * 1024 * 1024, 65)]),
  });
  await field("Add a document").setInputFiles(pdf(21));
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByText("larger than 20 MB")).toBeVisible();
  // Larger than the 10 MB that Next.js buffers by default.
  await field("Add a document").setInputFiles(pdf(12));
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByRole("link", { name: "Guide.pdf" })).toBeVisible();
  await expect(page.getByText("12.0 MB")).toBeVisible();

  await page.getByRole("button", { name: "Send for review" }).click();
  await expect(page.getByText("Waiting for review")).toBeVisible();
  await expect(field("Title")).toHaveCount(0);

  const admin = await (await browser.newContext()).newPage();
  await admin.goto("http://localhost:8000/admin/");
  await admin.getByLabel("Email").fill("admin@example.com");
  await admin.getByLabel("Password").fill(FIXTURE_PASSWORD);
  await admin.getByRole("button", { name: "Log in" }).click();
  await admin.goto("http://localhost:8000/admin/opportunities/opportunity/?q=solar");
  await admin.getByRole("link", { name: "E2E solar pump grant" }).click();
  await admin.getByRole("button", { name: "Save and publish" }).click();
  await expect(admin.getByText("is now published")).toBeVisible();

  await page.goto("/dashboard/notifications");
  await expect(page.getByRole("link", { name: "Notifications, 1 unread" })).toBeVisible();
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(page.getByRole("link", { name: "Notifications", exact: true })).toHaveCount(2);
  await page.goto(submissionUrl);
  await page.getByRole("link", { name: "View public page" }).click();
  await expect(page.getByText("1 March 2098, 17:00 Kigali time")).toBeVisible();
  await page.getByRole("link", { name: "E2E Kivu Cooperative" }).click();
  await expect(page.getByRole("link", { name: "kivu.example.com" })).toBeVisible();
  await expect(page.getByRole("link", { name: "E2E solar pump grant" })).toBeVisible();

  await page.goto(organizationUrl);
  await page.getByLabel("Email address", { exact: true }).fill("colleague@example.com");
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByText("We sent an invitation to")).toBeVisible();
  const colleague = await (await browser.newContext()).newPage();
  await colleague.goto(organizationUrl);
  await logIn(colleague, "colleague@example.com", FIXTURE_PASSWORD);
  await expect(colleague.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await colleague.goto("/organization");
  await colleague.getByRole("button", { name: "Accept" }).click();
  await colleague.getByRole("link", { name: "E2E Kivu Cooperative" }).click();
  await expect(colleague.getByText("E2E Colleague (you)")).toBeVisible();
  await expect(colleague.getByRole("button", { name: "Save profile" })).toHaveCount(0);

  await page.goto(submissionUrl);
  await page.getByRole("button", { name: "Take offline" }).click();
  await expect(page.getByText("Taken down")).toBeVisible();

  await page.goto(emailedLink("publisher@example.com", "/unsubscribe"));
  await page.getByRole("button", { name: "Stop these emails" }).click();
  await expect(page.getByText("We will not send you this kind of email again")).toBeVisible();
});

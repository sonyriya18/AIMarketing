// Client emails in the Eloqua Email Builder: each client's brand kit, links to the specific pages
// of its website, and layout modules added on request. Runs after the company tests, which set up
// Amil Dental from its client template.
import { test, expect, type Page } from "@playwright/test";
import { chooseAccount, signIn } from "./helpers";

async function openWithSample(page: Page, product: string) {
  await page.getByRole("button", { name: "Company home" }).first().click();
  await page.locator(".product-card", { hasText: product }).first().click();
  await page
    .getByRole("button", { name: "Add source account" })
    .first()
    .click();
  await page.getByRole("button", { name: "Create source account" }).click();
  await page.getByRole("button", { name: "Load sample data" }).first().click();
  await expect(page.getByText(/Loaded \d+ sample records/)).toBeVisible({
    timeout: 20000,
  });
}
const main = (page: Page, name: RegExp) =>
  page.getByRole("navigation", { name: "Main" }).getByRole("button", { name });

test("client emails: brand kit, specific page links and a 2-column module", async ({
  page,
}) => {
  test.setTimeout(180000);
  await signIn(page, "consultant@example.test");
  // Amil Dental was set up from its client template by the company tests.
  const account = page.getByLabel("Account", { exact: true });
  await expect(account).toBeVisible();
  const label = (await account.locator("option").allTextContents()).find((o) =>
    o.startsWith("Amil Dental"),
  )!;
  await chooseAccount(page, label);
  await openWithSample(page, "Oracle Eloqua");
  // The sample speaks the client's business.
  await expect(page.locator("main")).toContainText(/dental|Dental/);
  await main(page, /Email Builder/).click();
  const email = page.frameLocator(".email-preview iframe");
  await expect(
    email.getByRole("link", { name: "Explore dental plans" }),
  ).toHaveAttribute(
    "href",
    "https://www.amildental.com.br/individual-e-familiar/indfamcorretorb2c",
  );
  await expect(email.getByRole("link", { name: "Benefits" })).toHaveAttribute(
    "href",
    "https://www.amildental.com.br/beneficios-dental",
  );
  // Buttons pick a page by name from the client's link table.
  await page
    .getByRole("combobox", { name: "Link address" })
    .last()
    .selectOption({ label: "Plan – Dental Ouro Orto" });
  await expect(
    email.getByRole("link", { name: "Explore dental plans" }),
  ).toHaveAttribute(
    "href",
    "https://www.amildental.com.br/plano-odontologico/dental-ouro-orto-pf/970688_DENTALAPI",
  );
  // A 2-column module added on request (works without an AI key), linked to the pages named.
  await page.getByLabel("Start from").selectOption({
    label: "Amil Dental – member benefits",
  });
  await page
    .getByRole("button", {
      name: "Add a 2-column module linking member benefits and payment options",
    })
    .click();
  await expect(page.getByLabel("AI proposal")).toContainText(
    "Added a 2-column module",
  );
  await page.getByRole("button", { name: "Apply changes" }).click();
  await expect(
    email.locator('a[href="https://www.amildental.com.br/formasdepagamento"]'),
  ).toHaveCount(1);
  await expect(
    page.getByRole("textbox", { name: "Right column" }).first(),
  ).toBeVisible();
});

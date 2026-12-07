// Advanced builders on the synthetic sample data: Eloqua nurture program, Unity activation plan
// and Infinity journey what-if, each saved or recalculated through the real API.
import { test, expect, type Page } from "@playwright/test";
import { addAccount, signIn } from "./helpers";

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

test("nurture program, activation plan and journey what-if", async ({
  page,
}) => {
  test.setTimeout(180000);
  await signIn(page, "consultant@example.test");
  await addAccount(page, "Advanced test", [
    "Oracle Eloqua",
    "Oracle Unity Customer Data Platform",
    "Oracle Infinity",
  ]);

  // Eloqua: a program from the template, projected from measured rates, edited and saved.
  await openWithSample(page, "Oracle Eloqua");
  await main(page, /Email Builder/).click();
  await page.getByRole("button", { name: "Nurture Program Builder" }).click();
  await page.getByLabel("Planned audience size").fill("2000");
  await page.getByRole("button", { name: /template/ }).click();
  const kpis = page.getByLabel("Projected results");
  await expect(kpis).toContainText("2,000");
  await expect(kpis).toContainText("MQLs");
  const steps = page.locator(".adv-step");
  const before = await steps.count();
  await page
    .getByRole("button", { name: /Add email after Welcome email/ })
    .click();
  await expect(steps).toHaveCount(before + 1);
  await page.getByLabel("Days for Wait 3 days").fill("6");
  await expect(page.getByText("Wait 6 days").first()).toBeVisible();
  await expect(
    page.frameLocator('iframe[title^="Email preview"]').locator("body"),
  ).toContainText(/\w/);
  await page.getByRole("button", { name: /Save program as draft/ }).click();
  await expect(
    page.getByText(/Nurture program saved as a draft/),
  ).toBeVisible();

  // Unity: an audience, then who can really be reached and why not.
  await openWithSample(page, "Oracle Unity Customer Data Platform");
  await main(page, /Audience Builder/).click();
  await page.getByRole("button", { name: /Add condition/ }).click();
  await page.getByLabel("Field", { exact: true }).last().selectOption("email");
  await page
    .getByLabel("Operator", { exact: true })
    .last()
    .selectOption({ label: "has a value" });
  const plan = page.getByRole("region", { name: "Activation plan" });
  await expect(
    plan.getByRole("button", { name: "Plan activation" }),
  ).toBeEnabled();
  await plan.getByRole("button", { name: "Plan activation" }).click();
  await expect(plan).toContainText("Email-ready");
  await expect(plan).toContainText("Why people cannot be reached");
  await expect(plan.locator(".adv-ai li").first()).toBeVisible();
  await plan
    .getByRole("button", { name: /Save activation plan as draft/ })
    .click();
  await expect(
    page.getByText(/Activation plan saved as a draft/),
  ).toBeVisible();

  // Infinity: the measured funnel; a better step raises projected conversions; fixes per step.
  await openWithSample(page, "Oracle Infinity");
  await main(page, /Journey Flow/).click();
  await page.getByRole("button", { name: "Journey What-If" }).click();
  const results = page.getByLabel("Journey results");
  await expect(results).toContainText("Gain");
  await expect(results).toContainText("+0");
  const slider = page.getByLabel(/Change continuation for/).nth(1);
  await slider.fill("20");
  await expect(results).not.toContainText("+0");
  await page.getByRole("button", { name: /Suggest fixes with AI/ }).click();
  await expect(page.locator(".adv-fix").first()).toBeVisible();
  await page.screenshot({
    path: "test-results/journey-what-if.png",
    fullPage: true,
  });
});

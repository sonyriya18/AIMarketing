// Shared browser steps: local sign-in and the "Choose your account" screen shown after it.
import { expect, type Page } from "@playwright/test";

export const homeHeading = (page: Page) =>
  page.getByRole("heading", { name: /Good (morning|afternoon|evening)/ });

export async function signIn(page: Page, email: string, path = "/") {
  await page.goto(path);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("Work email").fill(email);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}

const picker = (page: Page) =>
  page.getByRole("heading", { name: "Choose your account" });

/** On the account picker: open an account (by its label, or the preselected one). */
export async function chooseAccount(page: Page, label?: string) {
  await expect(picker(page)).toBeVisible();
  if (label)
    await page.getByLabel("Account", { exact: true }).selectOption({ label });
  await page.getByRole("button", { name: /Continue to applications/ }).click();
  await expect(homeHeading(page)).toBeVisible();
}

const ALL_APPS = [
  "Oracle Responsys",
  "Oracle Eloqua",
  "Oracle Unity Customer Data Platform",
  "Oracle Infinity",
];

/** Creates an account through "Other account" (from the picker, or via Switch account) and opens it. */
export async function addAccount(
  page: Page,
  name: string,
  apps: string[] = ALL_APPS,
  website = "",
) {
  await expect(picker(page).or(homeHeading(page))).toBeVisible();
  if (!(await picker(page).isVisible()))
    await page.getByRole("button", { name: "Switch account" }).click();
  await expect(picker(page)).toBeVisible();
  await page
    .getByLabel("Account", { exact: true })
    .selectOption({ label: "Other account" });
  await page.getByLabel("Account name").fill(name);
  if (website) await page.getByLabel("Official business website").fill(website);
  const box = page.getByRole("group", { name: "Applications" });
  for (const a of ALL_APPS) {
    const c = box.getByLabel(a, { exact: true });
    if (apps.includes(a)) await c.check();
    else await c.uncheck();
  }
  await page.getByRole("button", { name: /Continue to applications/ }).click();
  await expect(homeHeading(page)).toBeVisible();
}

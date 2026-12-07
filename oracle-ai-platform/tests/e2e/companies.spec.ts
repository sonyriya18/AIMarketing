// Several client companies, each with its own entitled applications (example names only).
import { test, expect } from "@playwright/test";
import { addAccount, chooseAccount, homeHeading, signIn } from "./helpers";

const companies: [string, string[]][] = [
  [
    "Endeavour Group",
    ["Oracle Responsys", "Oracle Unity Customer Data Platform"],
  ],
  [
    "Dan Murphy's",
    [
      "Oracle Responsys",
      "Oracle Eloqua",
      "Oracle Unity Customer Data Platform",
      "Oracle Infinity",
    ],
  ],
];

test("each client company sees only its own applications", async ({ page }) => {
  await signIn(page, "consultant@example.test");
  // After signing in, the provider adds each company with its applications ("Other account").
  for (const [name, apps] of companies) await addAccount(page, name, apps);
  await page.getByRole("button", { name: "Provider console" }).click();
  await page.screenshot({
    path: "test-results/provider-console.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Company home" }).first().click();
  for (const [name, apps] of companies) {
    await page.getByLabel("Workspace").selectOption({ label: name });
    await expect(page.locator(".portal .eyebrow")).toHaveText(
      name.toUpperCase(),
    );
    const options = await page
      .getByLabel("Select your application")
      .locator("option")
      .allTextContents();
    expect(options.slice(1)).toEqual(apps);
  }
  // A company administrator sees the subscription but cannot change it.
  await page.getByRole("button", { name: "Workspace settings" }).click();
  await expect(page.getByLabel("Your subscription")).toContainText(
    "Oracle Eloqua: subscribed",
  );
  await expect(page.getByLabel("Your subscription")).toContainText(
    "To add or remove a tool, contact your platform provider.",
  );
  // A company sign-in link opens that company directly after verification.
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/?company=endeavour-group");
  await expect(
    page.getByRole("heading", { name: "Sign in to Endeavour Group" }),
  ).toBeVisible();
  await page.getByLabel("Work email").fill("consultant@example.test");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.locator(".portal .eyebrow").first()).toHaveText(
    "ENDEAVOUR GROUP",
  );
});

test("a client template brings the logo, rules and documentation links", async ({
  page,
}) => {
  await signIn(page, "consultant@example.test");
  // Amil Dental is offered on the account picker as a ready client template.
  await chooseAccount(page, "Amil Dental (set up)");
  const header = page.getByRole("button", { name: "Company home" });
  await expect(
    header.getByRole("img", { name: "Amil Dental logo" }),
  ).toHaveAttribute("src", "/brand/amil-dental-white.png");
  await expect(header.getByRole("img")).toHaveCount(1);
  const hero = page.getByRole("region", { name: "Client" });
  await expect(
    hero.getByRole("link", { name: /amildental\.com\.br/ }),
  ).toHaveAttribute("href", "https://www.amildental.com.br/");
  await expect(hero).toContainText("Dental health plans");
  await expect(hero).toContainText("America/Sao_Paulo");
  await expect(
    page.getByRole("region", { name: "Client profile" }),
  ).toHaveCount(0);
  // Quick actions lead straight into each application's builder.
  await expect(
    page.getByRole("navigation", { name: "Quick actions" }),
  ).toContainText("Create an email");
  // Inside an application: the official Oracle documentation is one click away.
  await page
    .getByLabel("Select your application")
    .selectOption({ label: "Oracle Eloqua" });
  await page.getByRole("button", { name: "Open application" }).click();
  await expect(page.getByRole("link", { name: /Oracle docs/ })).toHaveAttribute(
    "href",
    "https://docs.oracle.com/en/cloud/saas/marketing/eloqua-user/",
  );
  // Switch account shows the picker again, with the other client still on offer.
  await page.getByRole("button", { name: "Switch account" }).click();
  await expect(
    page.getByLabel("Account", { exact: true }).locator("option"),
  ).toContainText(["Amil Dental"]);
  await expect(homeHeading(page)).toHaveCount(0);
});

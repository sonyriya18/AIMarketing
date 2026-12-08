// Several client companies, each with its own entitled applications (example names only).
import { test, expect } from "@playwright/test";
import {
  addAccount,
  appCards,
  chooseAccount,
  homeHeading,
  openAppCard,
  setUpTemplate,
  signIn,
} from "./helpers";

const companies: [string, string[]][] = [
  [
    "Endeavour Group",
    ["Oracle Responsys", "Oracle Unity Customer Data Platform"],
  ],
  [
    "Harbour Retail Co",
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
    await page.getByRole("button", { name: "Switch account" }).click();
    await chooseAccount(page, name);
    await expect(page.locator(".portal .eyebrow")).toHaveText(
      name.toUpperCase(),
    );
    expect(await appCards(page)).toEqual(apps);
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
  // Amil Dental is offered on the account picker as a ready client template. The first time,
  // the person ticks the applications it uses; only those open for the account.
  await setUpTemplate(
    page,
    "Amil Dental",
    ["Oracle Eloqua", "Oracle Infinity"],
    { Eloqua: "2099-12-31", Infinity: "2098-06-30" },
  );
  expect(await appCards(page)).toEqual(["Oracle Eloqua", "Oracle Infinity"]);
  // Each ticked application keeps its own end date; unticked ones get none.
  const { companies } = await (
    await page.request.get("/api/provider/companies")
  ).json();
  const amil = companies.find(
    (c: { member: boolean; brand?: { template?: string } }) =>
      c.member && c.brand?.template === "amil-dental",
  );
  const ends = Object.fromEntries(
    amil.tools.map((t: { app: string; endsAt: string | null }) => [
      t.app,
      t.endsAt?.slice(0, 10) ?? null,
    ]),
  );
  expect(ends).toMatchObject({ eloqua: "2099-12-31", infinity: "2098-06-30" });
  expect(ends.responsys ?? null).toBeNull();
  // The top bar shows only the Oracle mark; the client's logo sits next to the greeting.
  const header = page.getByRole("button", { name: "Company home" });
  await expect(header.getByRole("img")).toHaveCount(1);
  await expect(header.getByRole("img", { name: "Oracle" })).toBeVisible();
  await expect(
    page.locator(".home-hero-client").getByRole("img", {
      name: "Amil Dental logo",
    }),
  ).toHaveAttribute("src", "/brand/amil-dental.png");
  // The home page stays plain: no coloured banner and no quick actions.
  await expect(
    page.getByRole("navigation", { name: "Quick actions" }),
  ).toHaveCount(0);
  // Inside an application: the official Oracle documentation is one click away.
  await openAppCard(page, "Oracle Eloqua");
  await expect(page.getByRole("link", { name: /Oracle docs/ })).toHaveAttribute(
    "href",
    "https://docs.oracle.com/en/cloud/saas/marketing/eloqua-user/",
  );
  // Each application bar carries the client's logo.
  await expect(
    page.locator(".application-nav .client-mark").getByRole("img", {
      name: "Amil Dental logo",
    }),
  ).toBeVisible();
  // Switch account shows the picker again, with the other client still on offer.
  await page.getByRole("button", { name: "Switch account" }).click();
  await expect(
    page.getByLabel("Account", { exact: true }).locator("option"),
  ).toContainText(["Amil Dental"]);
  // An existing account shows its applications as badges and opens straight away.
  await page
    .getByLabel("Account", { exact: true })
    .selectOption({ label: "Amil Dental" });
  await expect(page.getByLabel("Applications")).toHaveText(/Eloqua\s*Infinity/);
  await expect(page.getByRole("button", { name: /Continue to applications/ })).toBeVisible();
  await expect(homeHeading(page)).toHaveCount(0);
});

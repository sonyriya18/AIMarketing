import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clientExample } from "../server/examples-client";
import { CLIENT_TEMPLATES } from "../shared/clients";
import {
  discoverFields,
  previewDefinition,
  validateDefinition,
} from "../server/modules/unity";
import { ruleAudience } from "../server/modules/unity-audience";

const raw = JSON.parse(readFileSync("examples/unity.json", "utf8"));
const profilesFor = (slug: string) => {
  const t = CLIENT_TEMPLATES.find((x) => x.slug === slug)!;
  return (clientExample(raw, t.brand, "AUD") as any[]).filter(
    (r) => r.type === "profile",
  );
};
const build = (slug: string, request: string) => {
  const p = profilesFor(slug);
  const f = discoverFields(p);
  const r = ruleAudience(request, f, p)!;
  const d = validateDefinition(r.definition, f);
  return { r, count: previewDefinition(d, p).count, conds: d.conditions };
};

describe("Audience Builder rules on the account sample data", () => {
  it("fills Amil ideas with real conditions and a count", () => {
    const a = build(
      "amil",
      "Prospects in São Paulo with an email address and marketing consent",
    );
    expect(a.conds).toEqual(
      expect.arrayContaining([
        { field: "city", operator: "equals", value: "São Paulo" },
        { field: "customerStatus", operator: "equals", value: "prospect" },
        { field: "emailConsent", operator: "equals", value: "granted" },
      ]),
    );
    expect(a.count).toBeGreaterThan(0);
    expect(a.r.unsupported).toEqual([]);
    expect(a.r.assumptions.length).toBe(a.conds.length);
  });
  it("fills Endeavour ideas with the age check and the state", () => {
    const e = build(
      "endeavour-group",
      "Customers aged 18 or over with email consent in New South Wales",
    );
    expect(e.conds).toEqual(
      expect.arrayContaining([
        { field: "ageVerified", operator: "equals", value: "yes" },
        { field: "state", operator: "equals", value: "NSW" },
      ]),
    );
    expect(e.count).toBeGreaterThan(0);
  });
  it("counts time windows back from the snapshot, not from today", () => {
    const e = build("endeavour-group", "Age-verified customers who ordered in the last 90 days");
    const c = e.conds.find((x) => x.field === "lastPurchaseAt")!;
    expect(c.operator).toBe("after");
    expect(String(c.value) < "2026-10-27").toBe(true);
    expect(e.count).toBeGreaterThan(0);
  });
  it("reports what the data cannot express instead of guessing", () => {
    const p = profilesFor("amil");
    const r = ruleAudience("Age-verified customers who ordered in the last 90 days", discoverFields(p), p)!;
    expect(r.unsupported.join(" ")).toMatch(/age check/);
  });
});

describe("Sample data per account", () => {
  it("imports cleanly for every app and account (field length limits included)", async () => {
    const { parseBatch } = await import("../server/imports");
    const { plainSampleNames } = await import("../server/examples-client");
    const other = { displayName: "Northwind Outdoors", website: "https://northwind.example", logos: { primary: "https://northwind.example/logo.png" } } as any;
    for (const app of ["eloqua", "unity", "infinity"] as const)
      for (const brand of [...CLIENT_TEMPLATES.map((t) => t.brand), other]) {
        const recs = JSON.parse(readFileSync(`examples/${app}.json`, "utf8"));
        const r = parseBatch(app, [
          { content: JSON.stringify(plainSampleNames(clientExample(recs, brand, "AUD"))), format: "json", type: "mixed", name: "x.json" },
        ]);
        expect(r.errors, `${app} ${brand.displayName}`).toEqual([]);
      }
  });
  it("brands the sample emails without a broken image", () => {
    const amil = CLIENT_TEMPLATES.find((x) => x.slug === "amil")!.brand;
    const recs = JSON.parse(readFileSync("examples/eloqua.json", "utf8"));
    const html = (clientExample(recs, amil, "BRL") as any[]).filter((r) => typeof r.html === "string").map((r) => r.html).join("");
    expect(html).not.toMatch(/cdn\.example\.test/);
    expect(html).toMatch(/src="\/brand\/amil-dental[^"]*"/);
  });
});

describe("Audience card wording", () => {
  it("keeps the time window when the plan group name has a comma", () => {
    const p = profilesFor("amil");
    const r = ruleAudience(
      "People who viewed plan pages for Dental, family plans in the last 30 days, are not current customers, with email consent",
      discoverFields(p),
      p,
    )!;
    expect(r.definition.conditions.map((c) => c.field)).toEqual(
      expect.arrayContaining(["lastPageType", "lastVisitAt", "customerStatus", "emailConsent"]),
    );
  });
});

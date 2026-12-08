// Other accounts follow the industry their official website describes: journeys, sample names,
// email wording, recommendations and the profile sent to Responsys.
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { detectIndustry, INDUSTRIES, industryProfile } from "../shared/industry";
import { accountPack } from "../server/examples-client";
import * as A from "../server/advanced";
import { clientDocuments } from "../server/brand";
import { responsysProfile } from "../server/responsys-link";
import type { Brand } from "../shared/clients";

const harbour: Brand = {
  displayName: "Harbour Insurance",
  website: "https://www.harbour-insurance.example/",
  summary: "Harbour Insurance protects homes and cars across Australia. Get a quote online.",
  sector: "general",
  industry: "insurance",
  color: "#0E7C86",
  accent: "#f2a900",
  logos: { primary: "data:image/png;base64,iVBORw0KGgo=" },
  links: [
    { label: "Website", url: "https://www.harbour-insurance.example/" },
    { label: "Car insurance", url: "https://www.harbour-insurance.example/car" },
    { label: "Make a claim", url: "https://www.harbour-insurance.example/claims" },
  ],
  timezone: "Australia/Sydney",
};

describe("industry detection", () => {
  it("reads the industry from website words, not the name", () => {
    expect(detectIndustry("Car insurance, home insurance and make a claim online. Policy documents.")).toBe("insurance");
    expect(detectIndustry("Home loans, savings accounts and credit cards from your bank")).toBe("banking");
    expect(detectIndustry("Welcome to our company")).toBe("general");
    expect(industryProfile("nope").key).toBe("general");
  });
  it("every industry has complete copy", () => {
    for (const p of Object.values(INDUSTRIES)) {
      expect(Object.keys(p.journeys)).toHaveLength(8);
      for (const j of Object.values(p.journeys)) expect(j.every((v) => v.trim().length > 0)).toBe(true);
      expect(p.strategies.length).toBeGreaterThanOrEqual(4);
      expect(p.samples.campaigns).toHaveLength(6);
    }
  });
  it("is the same file in the platform and in Responsys", () => {
    const copy = "responsys/shared/business/industry.ts";
    if (existsSync(copy)) expect(readFileSync(copy, "utf8")).toBe(readFileSync("shared/industry.ts", "utf8"));
  });
});

describe("Other accounts follow their industry", () => {
  it("names sample campaigns, events, audiences and funnel steps for the industry", () => {
    const p = accountPack(harbour);
    expect(p.names["C-105"]).toBe("Renewal reminder campaign");
    expect(p.names["C-101"]).toBe("Harbour Insurance cover webinar invitation");
    expect(p.names["EV-2"]).toBe("Customer roadshow Sydney");
    expect(p.names["SEG-A"]).toBe("Policyholders with marketing consent");
    expect(p.tracking.checkout_start).toBe("Quote details completed");
  });
  it("keeps the general names for a general business", () => {
    const p = accountPack({ ...harbour, industry: "general" });
    expect(p.names["C-101"]).toBe("Harbour Insurance customer webinar invitation");
    expect(p.tracking.purchase).toBe("Purchase or sign-up confirmed");
  });
  it("writes Eloqua programs, Unity actions and Infinity fixes for the industry", () => {
    const text = JSON.stringify(A.programTemplate("welcome", harbour, "x"));
    expect(text).toContain("Your Harbour Insurance guide to insurance cover");
    expect(text).not.toContain("Endeavour");
    expect(A.ruleFixes("Quote started", undefined, harbour)).toContain(INDUSTRIES.insurance.tips.web);
  });
  it("gives the AI the industry and its legal line", () => {
    const docs = JSON.stringify(clientDocuments("Harbour", harbour));
    expect(docs).toContain("Industry (from the official website): Insurance");
    expect(docs).toContain("Product Disclosure Statement");
  });
  it("sends Responsys the profile, and nothing for client templates", () => {
    const p = responsysProfile(harbour)!;
    expect(p).toMatchObject({ industry: "insurance", primaryColor: "#0e7c86", accentColor: "#f2a900", logo: "data:image/png;base64,iVBORw0KGgo=" });
    expect(p.pages).toHaveLength(3);
    expect(responsysProfile({ ...harbour, template: "endeavour-group" })).toBeUndefined();
    expect(responsysProfile({ ...harbour, logos: { primary: "javascript:alert(1)" }, logoSource: undefined })!.logo).toBeUndefined();
  });
});

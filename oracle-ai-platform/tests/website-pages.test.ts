import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildWebsiteCatalog, withPageCards } from "../server/website-catalog";
import { programTemplate, validateProgram, withComparePlans } from "../server/advanced";
import { catalogDocument, productAudiences, readProductBlock, snap, writeProductBlock } from "../shared/products";
import { pageCandidates, pageCards } from "../shared/website-pages";

const site = "https://www.example.com/";
const checkedAt = "2026-12-09T00:00:00.000Z";
const home = `<!doctype html><html lang="en"><head><meta name="description" content="Group home description"><meta property="og:site_name" content="Example Group"></head><body>
<header><nav><a href="/">Home</a><a href="/services/home-loans">Home loans</a><a href="/careers">Careers</a><a href="/sustainability">Sustainability</a>
<a href="/brand/alpha">Alpha</a><a href="/brand/beta">Beta</a></nav></header>
<main><a href="/news/group-opens-new-store-in-sydney"><div><img src="/a.jpg" alt=""></div><div>3 December 2026 Group opens new store</div></a>
<a href="/news/group-reports-full-year-results-2026"><div>Group reports results</div></a></main></body></html>`;
const page = (title: string, description: string) => `<html><head><meta property="og:title" content="${title} | Example Group"><meta name="description" content="${description}"></head><body><h1>${title}</h1></body></html>`;
const opened = () => {
  const c = pageCandidates(home, site);
  const by = (u: string) => c.find((x) => x.url.endsWith(u))!;
  return pageCards(
    [
      { candidate: by("/services/home-loans"), url: by("/services/home-loans").url, html: page("Home loans", "Compare our home loan options and find one that suits you.") },
      { candidate: by("/sustainability"), url: by("/sustainability").url, html: page("Sustainability", "How we reduce our footprint, year by year.") },
      { candidate: by("/brand/alpha"), url: "https://www.example.com/home", html: home },
      { candidate: by("/brand/beta"), url: by("/brand/beta").url, html: page("Beta", "Beta is our specialist delivery brand for partners.") },
      { candidate: by("/group-opens-new-store-in-sydney"), url: by("/group-opens-new-store-in-sydney").url, html: page("Group opens new store in Sydney", "The new store opened this week with local partners.") },
      { candidate: by("/group-reports-full-year-results-2026"), url: by("/group-reports-full-year-results-2026").url, html: page("Group reports full-year results", "Sales grew across every region this year.") },
    ],
    site,
    home,
  );
};

describe("website page cards for Eloqua, Unity and Infinity", () => {
  it("keeps the same link rules as the Responsys reader", () => {
    const a = readFileSync("shared/website-pages.ts", "utf8");
    const b = readFileSync("responsys/server/modules/insights/business-offers.ts", "utf8");
    for (const rule of ["BRAND_PATH", "NEWS_PATH", "SKIP_PATH", "GENERIC_TEXT"]) {
      const re = new RegExp(`const ${rule} =\\s*(/.*/i);`);
      expect(a.match(re)?.[1], rule).toBe(b.match(re)?.[1]);
    }
  });

  it("turns the website's news, brand and key pages into cards, without links that go back home", () => {
    const catalog = withPageCards(buildWebsiteCatalog({ website: site, html: home, pageUrl: site, checkedAt }), opened());
    expect(catalog.products.map((p) => [p.kind, p.category, p.title])).toEqual([
      ["page", "Latest news", "Group opens new store in Sydney"],
      ["page", "Latest news", "Group reports full-year results"],
      ["brand", "Brands", "Beta"],
      ["page", "Pages", "Home loans"],
      ["page", "Pages", "Sustainability"],
    ]);
    expect(catalog.products.every((p) => p.price === undefined && p.description)).toBe(true);
    expect(catalog.categories.map((c) => c.name)).toContain("Latest news");
    const doc = catalogDocument(catalog, "Example Group")!;
    expect(doc.content).toContain("News: Group opens new store in Sydney – The new store opened this week");
    expect(doc.content).toContain("news, brand and key pages");
  });

  it("gives Unity audiences for news readers, brand explorers and key-page visitors", () => {
    const catalog = withPageCards(buildWebsiteCatalog({ website: site, html: home, pageUrl: site, checkedAt }), opened());
    expect(productAudiences(catalog, "Example Group").map((a) => a.name)).toEqual(["Brand explorers", "News readers", "Key page visitors"]);
  });

  it("keeps page cards with their description in saved email blocks", () => {
    const catalog = withPageCards(buildWebsiteCatalog({ website: site, html: home, pageUrl: site, checkedAt }), opened());
    const back = readProductBlock(writeProductBlock({ checkedAt, goal: "category", category: "Latest news", items: catalog.products.slice(0, 2).map(snap) }))!;
    expect(back.items.map((i) => [i.kind, i.title, i.description])).toEqual([
      ["page", "Group opens new store in Sydney", "The new store opened this week with local partners."],
      ["page", "Group reports full-year results", "Sales grew across every region this year."],
    ]);
  });

  it("adds a latest-news email to nurture programs when the website has no plans", () => {
    const brand = { displayName: "Example Group", website: site };
    const base = programTemplate("lead_nurture", brand, "Prospects");
    const catalog = withPageCards(buildWebsiteCatalog({ website: site, html: home, pageUrl: site, checkedAt }), opened());
    const p = withComparePlans(base, catalog, "lead_nurture", brand);
    const step = p.steps.find((s) => s.id === "cp1")!;
    expect(step.title).toBe("Latest news");
    expect(step.email!.subject).toBe("The latest news from Example Group");
    const cards = readProductBlock(step.email!.blocks.find((b) => b.type === "products")!.text2)!;
    expect(cards.items.map((i) => i.title)).toEqual(["Group opens new store in Sydney", "Group reports full-year results"]);
    const saved = validateProgram(p, brand, JSON.stringify(p));
    expect(saved.steps.find((s) => s.id === "cp1")!.email!.blocks.map((b) => b.type)).toEqual(["heading", "text", "products", "button"]);
  });
});

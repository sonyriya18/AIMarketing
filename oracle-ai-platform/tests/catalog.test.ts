import { describe, expect, it } from "vitest";
import { buildCatalog, parseFeed, parsePrice, responsysCsv, websiteOffers } from "../server/catalog-feed";
import {
  blockDrift,
  catalogDocument,
  pickProducts,
  priceText,
  productAudiences,
  productPages,
  readProductBlock,
  sampleProductPaths,
  snap,
  writeProductBlock,
} from "../shared/products";
import { validateEmailProposal } from "../server/ai";

const XML = `<?xml version="1.0"?><rss xmlns:g="http://base.google.com/ns/1.0"><channel>
<item><g:id>T1</g:id><title>Trail Tent 2P</title><link>https://shop.test/products/trail-tent-2p</link>
<g:image_link>https://shop.test/img/t1.jpg</g:image_link><g:price>399.00 AUD</g:price><g:sale_price>299.00 AUD</g:sale_price>
<g:availability>in stock</g:availability><g:product_type>Tents</g:product_type></item>
<item><g:id>B1</g:id><title>Alpine Boot</title><link>https://shop.test/products/alpine-boot</link>
<g:price>249.00 AUD</g:price><g:availability>out of stock</g:availability><g:product_type>Boots</g:product_type></item>
<item><g:id>J1</g:id><title>Rain Jacket</title><link>https://shop.test/products/rain-jacket</link>
<g:image_link>https://shop.test/img/j1.jpg</g:image_link><g:price>180.00 AUD</g:price><g:availability>in stock</g:availability><g:product_type>Jackets</g:product_type></item>
<item><g:id>X1</g:id><title>Unsafe</title><link>http://shop.test/products/unsafe</link><g:price>1 AUD</g:price></item>
</channel></rss>`;

describe("shop feed", () => {
  it("reads a Google Merchant feed and skips products without an https link", () => {
    const r = parseFeed(XML);
    expect(r.kind).toBe("merchant");
    expect(r.products.map((p) => p.id)).toEqual(["T1", "B1", "J1"]);
    expect(r.skipped).toBe(1);
    const t = r.products[0]!;
    expect(t.price).toBe(399);
    expect(t.salePrice).toBe(299);
    expect(t.currency).toBe("AUD");
    expect(priceText(t)).toBe("A$299 (was A$399)");
    expect(r.products[1]!.availability).toBe("out_of_stock");
  });

  it("reads a CSV export and a price with a currency", () => {
    const r = parseFeed("id,title,link,price,availability\nA,Mug,https://shop.test/p/mug,12.50 USD,in stock\n");
    expect(r.kind).toBe("csv");
    expect(r.products[0]).toMatchObject({ id: "A", price: 12.5, currency: "USD" });
    expect(parsePrice("€19,99").value).toBeCloseTo(19.99);
  });

  it("reads a Shopify store's products.json with compare-at prices as sales", () => {
    const r = parseFeed(
      JSON.stringify({
        products: [
          { id: 1, title: "Cap", handle: "cap", product_type: "Hats", variants: [{ price: "20.00", compare_at_price: "30.00", available: true }], images: [{ src: "https://cdn.test/cap.jpg" }] },
        ],
      }),
      "https://store.test",
    );
    expect(r.kind).toBe("shopify");
    expect(r.products[0]).toMatchObject({ url: "https://store.test/products/cap", price: 30, salePrice: 20 });
  });

  it("copies website offers word for word, with same-site links only", () => {
    const html = `<section class="promo"><h2>Summer sale</h2><p>Save 25% on all tents until 31 January.</p><a href="/sale">Shop the sale</a></section>
      <section><h2>About us</h2><p>We love the outdoors.</p></section>
      <aside class="offer"><h3>Free delivery</h3><p>Free delivery on orders over $100.</p><a href="https://evil.test/x">x</a></aside>`;
    const offers = websiteOffers(html, "https://shop.test/", "2026-12-08T00:00:00Z");
    expect(offers[0]).toMatchObject({ title: "Summer sale", text: "Save 25% on all tents until 31 January.", url: "https://shop.test/sale", source: "website" });
    expect(offers.some((o) => o.title === "About us")).toBe(false);
    expect(offers.every((o) => o.url.startsWith("https://shop.test"))).toBe(true);
  });

  it("exports a Responsys supplemental table without spreadsheet formulas", () => {
    const csv = responsysCsv([{ id: "=1+1", title: "@SUM", url: "https://shop.test/p", availability: "in_stock" }]);
    expect(csv.split("\n")[0]).toContain("PRODUCT_ID");
    expect(csv).not.toMatch(/(^|,)"?[=@+-]/m);
  });
});

describe("products in emails and insights", () => {
  const { products } = parseFeed(XML);
  const cat = buildCatalog({ kind: "merchant", url: "https://shop.test/feed.xml" }, { products, skipped: 1 }, [], "2026-12-08T00:00:00Z");

  it("never picks out-of-stock products and puts the biggest savings first", () => {
    expect(pickProducts(products, "offers").map((p) => p.id)).toEqual(["T1"]);
    expect(pickProducts(products, "new", { count: 6 }).some((p) => p.id === "B1")).toBe(false);
  });

  it("keeps a product block safe and spots price and stock changes", () => {
    const raw = writeProductBlock({ checkedAt: "2026-12-08T00:00:00Z", goal: "manual", items: [snap(products[0]!), { ...snap(products[2]!), image: "javascript:alert(1)" }] });
    const d = readProductBlock(raw)!;
    expect(d.items[1]!.image).toBeUndefined();
    const now = products.map((p) => (p.id === "T1" ? { ...p, salePrice: 279 } : p.id === "J1" ? { ...p, availability: "out_of_stock" as const } : p));
    expect(blockDrift(d, now)).toEqual({ gone: [], soldOut: ["Rain Jacket"], repriced: ["Trail Tent 2P"] });
  });

  it("joins page traffic to product pages and flags sold-out pages that still get visits", () => {
    const pages = [
      { key: "page:/products/alpine-boot", label: "/products/alpine-boot", values: { views: 900, sessions: 500, conversion: 0.01 } },
      { key: "page:/products/trail-tent-2p", label: "/products/trail-tent-2p", values: { views: 100, sessions: 80, conversion: 0.03 } },
      { key: "page:/products/rain-jacket", label: "https://shop.test/products/rain-jacket/", values: { views: 600, sessions: 300, conversion: 0.02 } },
      { key: "page:/about", label: "/about", values: { views: 400, sessions: 300, conversion: null } },
    ];
    const r = productPages(pages, products);
    expect(r.rows.map((x) => [x.product.id, x.insight])).toEqual([
      ["B1", "sold_out_traffic"],
      ["J1", "popular"],
      ["T1", "sale_low_traffic"],
    ]);
    expect(r.soldOutViews).toBe(900);
    expect(r.share).toBeCloseTo(1600 / 2000);
  });

  it("suggests product audiences and sample pages from the catalogue", () => {
    const a = productAudiences(cat, "Trail Co");
    expect(a.map((x) => x.id)).toEqual(expect.arrayContaining(["cat:Tents", "sale", "soldout"]));
    expect(sampleProductPaths(cat)).toEqual(["/products/trail-tent-2p", "/products/alpine-boot", "/products/rain-jacket"]);
  });

  it("gives AI only the feed's own facts", () => {
    const doc = catalogDocument(cat, "Trail Co")!;
    expect(doc.content).toContain("Trail Tent 2P A$299 (was A$399)");
    expect(doc.content).toContain("3 products");
  });

  it("does not let AI rewrite product or offer blocks", () => {
    const productBlock = { type: "products" as const, text: "Picked for you", url: "", text2: writeProductBlock({ checkedAt: "x", goal: "offers", items: [snap(products[0]!)] }) };
    const before = { subject: "Hi", preheader: "", blocks: [{ type: "heading" as const, text: "Hello", url: "" }, productBlock] };
    const raw = { subject: "Hi there", preheader: "", blocks: [{ type: "heading", text: "Hello!", url: "" }, { ...productBlock, text2: productBlock.text2.replace("299", "199") }, { type: "offer", text: "Fake offer", url: "" }] };
    const { email } = validateEmailProposal(raw, before, "make it friendlier", []);
    expect(email.blocks).toHaveLength(2);
    expect(email.blocks[1]).toEqual(productBlock);
  });
});

describe("shop feed switch", () => {
  it("is off by default; while off only the catalogue read from the official website is used", async () => {
    const { config } = await import("../server/config");
    const { registerCatalog, loadCatalog, shopFeedEnabled } = await import("../server/routes-catalog");
    const express = (await import("express")).default;
    const base = { NODE_ENV: "test", SESSION_SECRET: "test-session-secret-at-least-32-characters", ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64") };
    expect(config(base).shopFeed).toBe(false);
    expect(config({ ...base, SHOP_FEED: "on" }).shopFeed).toBe(true);
    const router = express.Router();
    registerCatalog(router, null as any, config(base));
    expect(shopFeedEnabled()).toBe(false);
    const dbWith = (data: unknown) => ({ tenant: (_w: string, fn: any) => fn({ query: async () => ({ rows: data ? [{ data }] : [] }) }) }) as any;
    const upload = { feed: { kind: "csv", fileName: "p.csv" }, products: [{ id: "1", title: "T", url: "https://a.example/p", availability: "in_stock" }], offers: [], checkedAt: null, skipped: 0, categories: [] };
    // An earlier upload stays stored but unused.
    expect((await loadCatalog(dbWith(upload), "w")).products).toEqual([]);
    expect((await loadCatalog(dbWith(null), "w")).offers).toEqual([]);
    const site = { ...upload, feed: { kind: "website", url: "https://a.example" } };
    expect((await loadCatalog(dbWith(site), "w")).products).toHaveLength(1);
    const app = express().use("/api", router);
    const res = await (await import("supertest")).default(app).post("/api/catalog/connect").send({});
    expect(res.status).toBe(404);
  });
});

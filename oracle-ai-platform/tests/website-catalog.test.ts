import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { brandCards, buildWebsiteCatalog, structuredProducts } from "../server/website-catalog";
import { programTemplate, validateProgram, withComparePlans } from "../server/advanced";
import { catalogDocument, priceText, productAudiences, readProductBlock, snap, writeProductBlock } from "../shared/products";

// Synthetic storefront in the shape of an Oracle Commerce home page (fictional plans and prices).
const card = (min: number, max: number, price: number) => ({ index: 0, min, max, prices: { card: price, boleto: price, cardcarencia: price * 1.1, boletocarencia: price * 1.1 } });
const template = (cpf: boolean) => `<!--ko if : $data.cpfProducts() == ${cpf}--><button class="${cpf ? 'selected cpf' : 'cpf'}">Para você, CPF</button><button class="${cpf ? 'cnpj' : 'selected cnpj'}">Para sua empresa, CNPJ</button><div class="credenciada"><button><svg><circle/></svg><span>Encontre seu dentista</span></button></div>
<!--ko if: minimum.card --><p>a partir de:</p><span data-bind="currency: {price: minimum.card/12}"></span><p class="price-detail"><span class="text">por mês/vida</span></p><!--/ko-->
<div class="payment-icn"><div class="card"><svg></svg><span>Parcelado no cartão de crédito</span></div>
<div class="prices"><span><bold data-bind="currency: {price: (minimum.boletocarencia / 12 )}"></bold> No boleto mensal <p>(pagamento contínuo)</p></span></div>
<div class="prices"><span><bold data-bind="currency: {price: minimum.boleto, currencyObj: x}"></bold> No boleto anual</span></div></div> x_precoNormativa`;
const home = JSON.stringify({
  benefits: { benefitsSectionTitle: 'Por ser cliente', benefitsCardsConfiguration: "[{'1':'Desconto Farmácia','2':'Desconto em farmácias parceiras para quem tem o plano.'}]" },
  data: { global: { site: { priceListGroup: { defaultPriceListGroup: { locale: 'pt_BR', currency: { currencyCode: 'BRL', symbol: 'R$' } } } } } },
  regions: [{ widgets: [
    { id: 'w1', collectionId: 'business-plans', templateSrc: `<button class="selected cnpj">Para sua empresa, CNPJ</button><p>Mensais a partir de:</p><span data-bind="currency: {price: minimum.card, x}"></span><p class="price-detail"><span class="text">por pessoa</span></p><div class="payment-icn"><div><span>No boleto mensal</span></div></div><div class="vidas"><span data-bind="text: ($data.min)+' a '+($data.max)+ ' pessoas'"></span></div> x_precoNormativa` },
    { id: 'w2', collectionId: 'consumer-plans', templateSrc: template(true) },
    { id: 'w3', collectionId: 'hidden-plans', templateSrc: template(true), hidden: true },
  ] }],
});
const products = JSON.stringify({ items: [
  { active: true, route: '/plano/basic-pf/1', x_nameHomeB2C: 'Basic PF', x_homeDescription: '<div class="coverage"><p>Nacional | de 1 a 19 vidas</p><ul><li>Canal</li><li>Siso</li></ul><div>+200 procedimentos</div></div>', x_precoNormativa: JSON.stringify({ ranges: [card(1, 2, 600), card(3, 19, 480)], minimum: { card: 480, boleto: 480, cardcarencia: 540, boletocarencia: 540 } }) },
  { active: true, route: 'https://elsewhere.example.net/plan', x_nameHomeB2C: 'Off-site plan', x_precoNormativa: JSON.stringify({ minimum: { card: 100 } }) },
  { active: false, route: '/plano/old/2', x_nameHomeB2C: 'Retired plan', x_precoNormativa: JSON.stringify({ minimum: { card: 100 } }) },
  { active: true, route: '/plano/broken/3', x_nameHomeB2C: 'No price', x_precoNormativa: '{bad' },
] });
const site = "https://dental.example.com/";
const checkedAt = new Date().toISOString();

describe("catalogue from the official website", () => {
  it("keeps one plan reader for Responsys and the platform", () => {
    const copy = "responsys/shared/business/commerce-plans.ts";
    if (existsSync(copy)) expect(readFileSync(copy, "utf8")).toBe(readFileSync("shared/commerce-plans.ts", "utf8"));
  });

  const cat = buildWebsiteCatalog({
    website: site,
    html: "<html><body><h1>Planos</h1></body></html>",
    pageUrl: site,
    checkedAt,
    commerce: { page: home, lists: { "consumer-plans": products, "business-plans": products } },
  });

  it("reads every plan listing with its published prices, and member benefits for members only", () => {
    expect(cat.feed).toEqual({ kind: "website", url: site });
    const plans = cat.products.filter((p) => p.kind === "plan");
    expect(plans.map((p) => p.plan!.group)).toEqual(["Para você, CPF", "Para sua empresa, CNPJ"]);
    expect(plans[0]!.title).toBe("Basic PF");
    expect(priceText(plans[0]!)).toBe("a partir de R$40,00 por mês/vida");
    expect(priceText(plans[1]!)).toBe("Mensais a partir de R$480,00 por pessoa");
    expect(plans[1]!.plan!.payments).toContain("3 a 19 pessoas: R$480,00");
    expect(plans.every((p) => p.url === "https://dental.example.com/plano/basic-pf/1")).toBe(true);
    expect(cat.offers).toEqual([expect.objectContaining({ title: "Desconto Farmácia", audience: "members" })]);
  });

  it("gives prospects the plan cards and current members the member benefits", () => {
    const ideas = productAudiences(cat, "Dental Example");
    expect(ideas.map((a) => a.name)).toEqual(["Plan prospects: Para você, CPF", "Plan prospects: Para sua empresa, CNPJ", "Current members"]);
    expect(ideas[0]!.request).toMatch(/not current customers/);
    expect(ideas[2]!.activation).toMatch(/never send these to prospects/);
    const doc = catalogDocument(cat, "Dental Example")!;
    expect(doc.content).toContain("Plan (Para você, CPF): Basic PF – a partir de R$40,00 por mês/vida");
    expect(doc.content).toContain("Member benefit (current customers only)");
  });

  it("keeps plan details in saved email blocks, text only", () => {
    const block = writeProductBlock({ checkedAt, goal: "new", items: [snap(cat.products[0]!), { id: "x", title: "Bad", url: "javascript:alert(1)" } as any] });
    const back = readProductBlock(block)!;
    expect(back.items).toHaveLength(1);
    expect(back.items[0]!.plan).toMatchObject({ price: "R$40,00", group: "Para você, CPF", features: ["Canal", "Siso"] });
    expect(readProductBlock(JSON.stringify({ items: [{ title: "P", url: "https://a.example/p", kind: "plan", plan: { price: 5 } }] }))!.items[0]!.plan).toBeUndefined();
  });

  it("reads brand pages, structured products and Shopify stores from other websites", () => {
    const brands = brandCards('<a href="/brand/alpha" class="nav"><div>Alpha &amp; Co</div></a><a href="/brand/alpha">Alpha &amp; Co</a><a href="https://other.example/brand/x">X</a><a href="/about">About</a>', "https://group.example.com/");
    expect(brands.map((b) => [b.title, b.url, b.kind])).toEqual([["Alpha & Co", "https://group.example.com/brand/alpha", "brand"]]);
    const ld = structuredProducts('<script type="application/ld+json">{"@graph":[{"@type":"Product","name":"Tent","url":"/p/tent","offers":{"price":"349.00","priceCurrency":"AUD"}},{"@type":"Product","name":"Elsewhere","url":"https://x.example/p","offers":{"price":"1"}}]}</script>', "https://shop.example.com/");
    expect(ld.map((p) => [p.title, p.price, p.currency, p.url])).toEqual([["Tent", 349, "AUD", "https://shop.example.com/p/tent"]]);
    const shop = buildWebsiteCatalog({ website: "https://shop.example.com", html: "<html></html>", pageUrl: "https://shop.example.com/", checkedAt, shopify: JSON.stringify({ products: [{ id: 1, title: "Jacket", handle: "jacket", product_type: "Jackets", variants: [{ price: "80.00", compare_at_price: "100.00", available: true }] }] }) });
    expect(shop.products.map((p) => [p.title, p.salePrice, p.price, p.kind])).toEqual([["Jacket", 80, 100, "product"]]);
    const none = buildWebsiteCatalog({ website: "https://plain.example.com", html: "<p>Hello</p>", pageUrl: "https://plain.example.com/", checkedAt });
    expect(none.products).toEqual([]);
  });

  it("adds a compare-plans email to nurture programs, with the first listing's plan cards", () => {
    const brand = { displayName: "Dental Example", website: site };
    const base = programTemplate("lead_nurture", brand, "Prospects");
    const two = JSON.parse(products);
    two.items.push({ ...two.items[0], route: "/plano/plus-pf/4", x_nameHomeB2C: "Plus PF" });
    const both = buildWebsiteCatalog({ website: site, html: "", pageUrl: site, checkedAt, commerce: { page: home, lists: { "consumer-plans": JSON.stringify(two), "business-plans": products } } });
    expect(withComparePlans(base, cat, "lead_nurture", brand)).toBe(base);
    const p = withComparePlans(base, both, "lead_nurture", brand);
    expect(p.steps.length).toBe(base.steps.length + 2);
    const step = p.steps.find((s) => s.id === "cp1")!;
    const cards = readProductBlock(step.email!.blocks.find((b) => b.type === "products")!.text2)!;
    expect(cards.items.map((i) => [i.title, i.plan!.group])).toEqual([["Basic PF", "Para você, CPF"], ["Plus PF", "Para você, CPF"]]);
    const saved = validateProgram(p, brand, JSON.stringify(p));
    expect(saved.steps.find((s) => s.id === "cp1")!.email!.blocks.map((b) => b.type)).toEqual(["heading", "text", "products", "button"]);
    expect(withComparePlans(base, both, "event", brand)).toBe(base);
    expect(withComparePlans(base, { ...both, feed: { kind: "csv" } }, "lead_nurture", brand)).toBe(base);
  });
});

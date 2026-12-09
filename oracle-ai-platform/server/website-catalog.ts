// The official website as a catalogue, read automatically when no shop feed is connected:
// - Oracle Commerce plan listings (e.g. Amil: personal and business plans, prices as published),
//   with the member benefits the store publishes (for current customers only);
// - a Shopify store's public product list, or products with prices in the page's structured data;
// - otherwise, cards for the news articles, brand pages and key pages the home page links to, each
//   with the page's own title and description, no prices (links that redirect home are left out);
// - offers published on the home page.
// Everything is copied as published, with the date it was read. Nothing is invented: when the
// website shows none of these, the catalogue is empty and the screens stay as they were.
import { createHash } from "node:crypto";
import { commerceBenefits, commercePlans, planListings, plainText, plansUrl, type CommercePlan } from "../shared/commerce-plans";
import { categoriesOf, type Catalog, type Offer, type Product } from "../shared/products";
import { BROWSER_UA, checkWebsite, decode, safeGet } from "./website-brand";
import { PAGE_GROUPS, pageCandidates, pageCards, type PageCard } from "../shared/website-pages";
import { parseShopifyJson, websiteOffers } from "./catalog-feed";

const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);
const host = (u: string) => new URL(u).hostname.replace(/^www\./, "");
const MEMBERS = /\b(members? only|existing (customers|members)|for (our )?members|quem é|por ser (cliente|beneficiário)|somente.*(cliente|beneficiário))\b/i;

export function planProduct(p: CommercePlan): Product {
  return {
    id: "plan-" + hash(p.id),
    title: p.name,
    url: p.url,
    ...(p.coverage ? { description: p.coverage } : {}),
    price: p.value,
    availability: "in_stock",
    category: p.group || "Plans",
    kind: "plan",
    plan: {
      group: p.group,
      coverage: p.coverage,
      features: p.features,
      procedures: p.procedures,
      priceFrom: p.priceFrom,
      price: p.price,
      pricePer: p.pricePer,
      payments: p.payments,
      button: p.button,
    },
  };
}

/** Products with a published price in the page's structured data (schema.org Product), same site only. */
export function structuredProducts(html: string, pageUrl: string): Product[] {
  const out: Product[] = [];
  const site = host(pageUrl);
  const visit = (node: any, depth = 0) => {
    if (!node || typeof node !== "object" || depth > 8 || out.length >= 30) return;
    if (Array.isArray(node)) return node.forEach((n) => visit(n, depth + 1));
    const type = ([] as unknown[]).concat(node["@type"]).map(String);
    if (type.includes("Product")) {
      const offer = ([] as any[]).concat(node.offers || [])[0] || {};
      const price = Number(offer.price ?? offer.lowPrice);
      let url: URL | null = null;
      try {
        url = new URL(String(node.url || offer.url || pageUrl), pageUrl);
      } catch {
        url = null;
      }
      const title = plainText(String(node.name || "")).slice(0, 200);
      if (title && url && url.protocol === "https:" && host(url.href) === site && Number.isFinite(price) && price > 0) {
        const image = ([] as unknown[]).concat(node.image || [])[0];
        out.push({
          id: "ld-" + hash(url.href + title),
          title,
          url: url.href,
          ...(typeof image === "string" && /^https:\/\//i.test(image) ? { image } : {}),
          price,
          ...(typeof offer.priceCurrency === "string" ? { currency: offer.priceCurrency.slice(0, 3).toUpperCase() } : {}),
          availability: /OutOfStock/i.test(String(offer.availability || "")) ? "out_of_stock" : "in_stock",
          ...(typeof node.category === "string" ? { category: plainText(node.category).slice(0, 80) } : {}),
          kind: "product",
        });
      }
    }
    for (const v of Object.values(node)) if (v && typeof v === "object") visit(v, depth + 1);
  };
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi))
    try {
      visit(JSON.parse(m[1]!));
    } catch {
      /* unreadable block */
    }
  return out;
}

/** Brand pages linked from the website (link text as the brand name), same site only, no prices. */
export function brandCards(html: string, pageUrl: string): Product[] {
  const out: Product[] = [];
  const site = host(pageUrl);
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#?]+)["'][^>]*>([\s\S]{1,400}?)<\/a>/gi)) {
    let url: URL;
    try {
      url = new URL(decode(m[1]!), pageUrl);
    } catch {
      continue;
    }
    if (url.protocol !== "https:" || host(url.href) !== site || !/^\/(our-)?brands?\/[a-z0-9-]{2,60}\/?$/i.test(url.pathname)) continue;
    const title = plainText(decode(m[2]!)).slice(0, 80);
    if (!title || title.length < 2 || out.some((p) => p.url === url.href || p.title === title)) continue;
    out.push({ id: "brand-" + hash(url.href), title, url: url.href, availability: "unknown", category: "Brands", kind: "brand" });
    if (out.length >= 12) break;
  }
  return out;
}

/** Builds the website catalogue from what was read (pure; used by the reader and the tests). */
export function buildWebsiteCatalog(input: {
  website: string;
  html: string;
  pageUrl: string;
  checkedAt: string;
  /** Oracle Commerce page JSON and each listing's products JSON (by collection id). */
  commerce?: { page: string; lists: Record<string, string> };
  shopify?: string;
}): Catalog {
  const { html, pageUrl, checkedAt } = input;
  let products: Product[] = [];
  const offers: Offer[] = [];
  const origin = new URL(pageUrl).origin;
  if (input.commerce) {
    for (const listing of planListings(input.commerce.page))
      products.push(...commercePlans(input.commerce.lists[listing.collectionId] || "", listing, origin).map(planProduct));
    for (const b of commerceBenefits(input.commerce.page, pageUrl))
      offers.push({
        id: "benefit-" + hash(b.url + b.title),
        title: b.title,
        text: b.text,
        url: b.url,
        source: "website",
        checkedAt,
        audience: b.audience === "members" ? "members" : "all",
      });
  }
  if (!products.length && input.shopify)
    try {
      products = (parseShopifyJson(JSON.parse(input.shopify), origin) as (Product | null)[])
        .filter((p): p is Product => !!p)
        .slice(0, 60)
        .map((p) => ({ ...p, kind: "product" as const }));
    } catch {
      /* not a product list */
    }
  if (!products.length) products = structuredProducts(html, pageUrl);
  if (!products.length) products = brandCards(html, pageUrl);
  for (const o of websiteOffers(html, pageUrl, checkedAt))
    if (!offers.some((x) => x.title === o.title)) offers.push({ ...o, audience: MEMBERS.test(`${o.title} ${o.text}`) ? "members" : "all" });
  return {
    feed: { kind: "website", url: input.website },
    products,
    offers: offers.slice(0, 10),
    checkedAt,
    skipped: 0,
    categories: categoriesOf(products),
  };
}

/** Replaces link-only brand cards with page cards read from the website (news, brands, key pages). */
export function withPageCards(catalog: Catalog, cards: PageCard[]): Catalog {
  const products: Product[] = [
    ...catalog.products.filter((p) => p.kind !== "brand"),
    ...cards.map((c): Product => ({
      id: (c.group === PAGE_GROUPS.brands ? "brand-" : "page-") + hash(c.url),
      title: c.title,
      url: c.url,
      description: c.description,
      availability: "unknown",
      category: c.group,
      kind: c.group === PAGE_GROUPS.brands ? "brand" : "page",
    })),
  ];
  return { ...catalog, products, categories: categoriesOf(products) };
}

/** Reads the official website (public HTTPS only, same protections as the brand reader). */
export async function readWebsiteCatalog(website: string, timeoutMs = 25_000): Promise<Catalog> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  const checkedAt = new Date().toISOString();
  try {
    const start = checkWebsite(website);
    const home = start.hostname.replace(/^www\./, "");
    const read = async (url: URL, accept: string) => {
      try {
        return await safeGet(url, accept, 3_000_000, ctl.signal, home);
      } catch (e) {
        if (!/HTTP 403/.test(String((e as Error)?.message))) throw e;
        return safeGet(url, accept, 3_000_000, ctl.signal, home, 0, BROWSER_UA);
      }
    };
    const page = await read(start, "text/html,application/xhtml+xml");
    const html = page.body.toString("utf8");
    const url = new URL(page.url);
    let commerce: { page: string; lists: Record<string, string> } | undefined;
    if (/id=["']oracle-cc["']|\/ccstore\//i.test(html)) {
      try {
        const json = (await read(new URL(`/ccstore/v1/pages/${url.pathname === "/" ? "home" : encodeURIComponent(url.pathname.slice(1))}`, url), "application/json")).body.toString("utf8");
        const lists: Record<string, string> = {};
        await Promise.allSettled(
          planListings(json).map(async (l) => {
            lists[l.collectionId] = (await read(new URL(plansUrl(l, url.origin)), "application/json")).body.toString("utf8");
          }),
        );
        commerce = { page: json, lists };
      } catch {
        /* the store's page data is not public */
      }
    }
    let shopify: string | undefined;
    if (/cdn\.shopify\.com|Shopify\.theme/i.test(html))
      try {
        shopify = (await read(new URL("/products.json?limit=60", url), "application/json")).body.toString("utf8");
      } catch {
        /* no public product list */
      }
    const catalog = buildWebsiteCatalog({ website, html, pageUrl: page.url, checkedAt, commerce, shopify });
    // Websites without plans or products: cards for the news, brand and key pages the home page links to,
    // as each page publishes them. Links that now redirect to the home page are left out.
    if (!catalog.products.some((p) => p.kind !== "brand")) {
      const candidates = pageCandidates(html, page.url);
      const read2 = await Promise.allSettled(
        candidates.map(async (candidate) => {
          const got = await read(new URL(candidate.url), "text/html,application/xhtml+xml");
          return { candidate, url: got.url, html: got.body.toString("utf8") };
        }),
      );
      return withPageCards(catalog, pageCards(read2.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])), page.url, html));
    }
    return catalog;
  } finally {
    clearTimeout(timer);
  }
}

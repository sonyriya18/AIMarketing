// Reads a company's online shop feed into its product catalogue: Google Merchant Center feeds
// (RSS or Atom XML), Shopify stores (products.json) and CSV or JSON product files. Feeds are
// fetched with the same protections as the website reader (public HTTPS only, pinned address,
// size and time limits). Website offers are copied word for word from the official website.
import { createHash } from "node:crypto";
import { parse as parseCsvSync } from "csv-parse/sync";
import { checkWebsite, safeGet } from "./website-brand";
import { categoriesOf, onSale, priceText, type Availability, type Catalog, type FeedKind, type Offer, type Product } from "../shared/products";

export const MAX_PRODUCTS = 2000;
const FEED_LIMIT = 8_000_000;

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => safeChar(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => safeChar(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
const safeChar = (n: number) => (n > 0 && n < 0x110000 && n !== 0xfffe ? String.fromCodePoint(n) : "");
/** Plain text: tags removed (descriptions often carry HTML), spaces collapsed. */
const plain = (s: string | undefined, max: number) =>
  decode(decode(s || ""))
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

const https = (v: string | undefined, base?: string) => {
  if (!v) return undefined;
  try {
    const u = new URL(plain(v, 2000), base);
    return u.protocol === "https:" && !u.username && !u.password ? u.href : undefined;
  } catch {
    return undefined;
  }
};

/** "29.99 AUD", "AUD 29.99", "$29.99", "1.299,90" → number and currency. */
export function parsePrice(v: string | number | undefined): { value?: number; currency?: string } {
  if (v === undefined || v === null || v === "") return {};
  if (typeof v === "number") return Number.isFinite(v) && v >= 0 ? { value: v } : {};
  const s = plain(v, 60);
  const currency = s.match(/\b([A-Z]{3})\b/)?.[1];
  let num = s.replace(/[^0-9.,]/g, "");
  if (/,\d{2}$/.test(num) && !/\.\d{2}$/.test(num)) num = num.replace(/\./g, "").replace(",", ".");
  else num = num.replace(/,/g, "");
  const value = Number(num);
  return num && Number.isFinite(value) && value >= 0 && value < 1e9 ? { value, currency } : { currency };
}

function availability(v: string | boolean | undefined): Availability {
  if (v === true) return "in_stock";
  if (v === false) return "out_of_stock";
  const s = String(v || "").toLowerCase().replace(/[\s-]+/g, "_");
  if (/^(in_stock|instock|available|yes|true|1|limited_availability)$/.test(s) || s.endsWith("/instock")) return "in_stock";
  if (/^(out_of_stock|outofstock|sold_out|soldout|no|false|0|discontinued)$/.test(s) || s.endsWith("/outofstock")) return "out_of_stock";
  if (/^(preorder|pre_order|backorder)$/.test(s) || s.endsWith("/preorder")) return "preorder";
  return "unknown";
}

type Raw = { id?: string; title?: string; description?: string; link?: string; image?: string; price?: string | number; sale?: string | number; currency?: string; availability?: string | boolean; brand?: string; category?: string };

function product(r: Raw, base?: string): Product | null {
  const title = plain(r.title, 150);
  const url = https(r.link, base);
  if (!title || !url) return null;
  const price = parsePrice(r.price);
  const sale = parsePrice(r.sale);
  const currency = (r.currency || price.currency || sale.currency || "").toUpperCase().slice(0, 3) || undefined;
  const p: Product = {
    id: plain(r.id, 80) || createHash("sha256").update(url).digest("hex").slice(0, 16),
    title,
    url,
    availability: availability(r.availability),
  };
  const description = plain(r.description, 300);
  if (description) p.description = description;
  const image = https(r.image, base);
  if (image) p.image = image;
  if (price.value !== undefined) p.price = price.value;
  if (sale.value !== undefined && (p.price === undefined || sale.value < p.price)) p.salePrice = sale.value;
  if (p.salePrice !== undefined && p.price === undefined) {
    p.price = p.salePrice;
    delete p.salePrice;
  }
  if (currency && /^[A-Z]{3}$/.test(currency)) p.currency = currency;
  const brand = plain(r.brand, 80);
  if (brand) p.brand = brand;
  const category = plain(r.category, 200).split(/\s*>\s*/).filter(Boolean).pop()?.slice(0, 80);
  if (category) p.category = category;
  return p;
}

/** The value of <tag> or <g:tag> inside an XML item. */
function tag(xml: string, ...names: string[]) {
  for (const n of names) {
    const m = xml.match(new RegExp(`<(?:[a-z]+:)?${n}\\b[^>]*>([\\s\\S]*?)</(?:[a-z]+:)?${n}>`, "i"));
    if (m) return m[1];
    const href = xml.match(new RegExp(`<(?:[a-z]+:)?${n}\\b[^>]*href="([^"]+)"`, "i"));
    if (href) return href[1];
  }
  return undefined;
}

/** Google Merchant Center feed (RSS 2.0 <item> or Atom <entry>). */
export function parseMerchantXml(xml: string, base?: string) {
  const items = [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => m[2]!);
  return items.map((x) =>
    product(
      {
        id: tag(x, "id"),
        title: tag(x, "title"),
        description: tag(x, "description", "summary"),
        link: tag(x, "link"),
        image: tag(x, "image_link", "image"),
        price: tag(x, "price"),
        sale: tag(x, "sale_price"),
        availability: tag(x, "availability"),
        brand: tag(x, "brand"),
        category: tag(x, "product_type", "google_product_category"),
      },
      base,
    ),
  );
}

/** Shopify store: /products.json. */
export function parseShopifyJson(data: any, storeUrl: string) {
  const origin = new URL(storeUrl).origin;
  return (Array.isArray(data?.products) ? data.products : []).map((p: any) => {
    const variants = Array.isArray(p?.variants) ? p.variants : [];
    const v = variants.find((x: any) => x?.available) || variants[0] || {};
    const price = Number(v.price), compare = Number(v.compare_at_price);
    const sale = Number.isFinite(compare) && compare > price;
    return product(
      {
        id: String(p?.id ?? ""),
        title: p?.title,
        description: p?.body_html,
        link: p?.handle ? `${origin}/products/${encodeURIComponent(String(p.handle))}` : undefined,
        image: p?.images?.[0]?.src || p?.image?.src,
        price: sale ? compare : price,
        sale: sale ? price : undefined,
        availability: variants.length ? variants.some((x: any) => x?.available) : undefined,
        brand: p?.vendor,
        category: p?.product_type,
      },
      origin,
    );
  });
}

const COLUMN: Record<keyof Raw, RegExp> = {
  id: /^(id|sku|product_?id|item_?id|g:id)$/i,
  title: /^(title|name|product_?name|g:title)$/i,
  description: /^(description|desc|summary|g:description)$/i,
  link: /^(link|url|product_?url|page|g:link)$/i,
  image: /^(image|image_?link|image_?url|img|g:image_link)$/i,
  price: /^(price|regular_?price|g:price)$/i,
  sale: /^(sale_?price|special_?price|offer_?price|g:sale_price)$/i,
  currency: /^(currency|currency_?code)$/i,
  availability: /^(availability|stock|in_?stock|stock_?status|g:availability)$/i,
  brand: /^(brand|vendor|manufacturer|g:brand)$/i,
  category: /^(category|product_?type|type|collection|g:product_type)$/i,
};

/** Rows with any of the usual column names (CSV or a JSON array of objects). */
export function parseRows(rows: Record<string, unknown>[], base?: string) {
  const first = rows[0] || {};
  const map: Partial<Record<keyof Raw, string>> = {};
  for (const key of Object.keys(first))
    for (const [field, re] of Object.entries(COLUMN) as [keyof Raw, RegExp][])
      if (!map[field] && re.test(key.trim())) map[field] = key;
  return rows.map((r) => {
    const raw: Raw = {};
    for (const [field, key] of Object.entries(map) as [keyof Raw, string][]) {
      const v = r[key];
      if (v !== undefined && v !== null) (raw as any)[field] = typeof v === "number" || typeof v === "boolean" ? v : String(v);
    }
    return product(raw, base);
  });
}

export function parseFeed(content: string, base?: string): { kind: FeedKind; products: Product[]; skipped: number } {
  const text = content.replace(/^﻿/, "").trim();
  let kind: FeedKind;
  let list: (Product | null)[];
  if (text.startsWith("<")) {
    kind = "merchant";
    list = parseMerchantXml(text, base);
  } else if (text.startsWith("{") || text.startsWith("[")) {
    const data = JSON.parse(text);
    if (Array.isArray(data?.products) && data.products.some((p: any) => p?.handle || p?.variants)) {
      if (!base) throw new Error("A Shopify product file needs the store address");
      kind = "shopify";
      list = parseShopifyJson(data, base);
    } else {
      kind = "json";
      list = parseRows(Array.isArray(data) ? data : Array.isArray(data?.products) ? data.products : [], base);
    }
  } else {
    kind = "csv";
    const delimiter = (text.split("\n")[0] || "").includes("\t") ? "\t" : (text.split("\n")[0] || "").split(";").length > (text.split("\n")[0] || "").split(",").length ? ";" : ",";
    list = parseRows(parseCsvSync(text, { columns: true, skip_empty_lines: true, relax_column_count: true, delimiter, bom: true }), base);
  }
  const seen = new Set<string>();
  const products: Product[] = [];
  let skipped = 0;
  for (const p of list) {
    if (!p || seen.has(p.id) || products.length >= MAX_PRODUCTS) {
      skipped++;
      continue;
    }
    seen.add(p.id);
    products.push(p);
  }
  if (!products.length) throw new Error("No products with a name and an HTTPS product link were found in this feed");
  return { kind, products, skipped };
}

const PROMO = /\b(offer|offers|sale|discount|save|saving|deal|deals|promo|promotion|cashback|bonus|free shipping|free delivery|% off|off)\b/i;

/** Offers published on the website: a section or card with a heading and promotional words, copied as written. */
export function websiteOffers(html: string, pageUrl: string, checkedAt: string): Offer[] {
  const clean = html.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ");
  const found: Offer[] = [];
  const blocks = [
    ...clean.matchAll(/<(article|section|aside)\b[^>]*>([\s\S]*?)<\/\1>/gi),
    ...clean.matchAll(/<div\b[^>]*class="[^"]*(?:promo|offer|deal|sale|banner)[^"]*"[^>]*>([\s\S]*?)<\/div>/gi),
  ];
  for (const b of blocks) {
    const inner = b[2] ?? b[1] ?? "";
    const heading = plain(inner.match(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i)?.[1], 160);
    // The offer's own sentences: its paragraphs, or the block text without its heading.
    const paras = [...inner.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => plain(m[1], 600)).filter(Boolean);
    const body = (paras.length ? paras.join(" ") : plain(inner.replace(/<h[1-6]\b[^>]*>[\s\S]*?<\/h[1-6]>/i, " "), 600)).slice(0, 600);
    if (!heading || body.length < 12 || !PROMO.test(`${heading} ${body}`)) continue;
    const href = inner.match(/<a\b[^>]*href="([^"]+)"/i)?.[1];
    let url = pageUrl;
    try {
      const u = new URL(decode(href || ""), pageUrl);
      if (href && u.protocol === "https:" && u.hostname.replace(/^www\./, "") === new URL(pageUrl).hostname.replace(/^www\./, "")) url = u.href;
    } catch {
      /* keep the page itself */
    }
    const id = createHash("sha256").update(`${url}:${heading}:${body}`).digest("hex").slice(0, 20);
    if (!found.some((o) => o.id === id)) found.push({ id, title: heading, text: body, url, source: "website", checkedAt });
    if (found.length >= 8) break;
  }
  return found;
}

/** Sale prices in the feed as offers (biggest discounts first). */
export function feedOffers(products: Product[], checkedAt: string): Offer[] {
  return products
    .filter(onSale)
    .sort((a, b) => b.price! - b.salePrice! - (a.price! - a.salePrice!))
    .slice(0, 12)
    .map((p) => ({ id: `feed-${p.id}`, title: p.title, text: priceText(p), url: p.url, source: "feed" as const, productId: p.id, checkedAt }));
}

export function buildCatalog(
  feed: Catalog["feed"],
  parsed: { products: Product[]; skipped: number },
  siteOffers: Offer[],
  checkedAt: string,
): Catalog {
  return {
    feed,
    products: parsed.products,
    offers: [...siteOffers, ...feedOffers(parsed.products, checkedAt)],
    checkedAt,
    skipped: parsed.skipped,
    categories: categoriesOf(parsed.products),
  };
}

/** Fetch a feed address (or try the Shopify store at the website) and parse it. */
export async function fetchFeed(feedUrl: string | undefined, website: string | undefined, timeoutMs = 25_000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const accept = "application/xml,text/xml,application/rss+xml,application/json,text/csv,text/plain;q=0.8,*/*;q=0.5";
    if (feedUrl) {
      const url = checkWebsite(feedUrl);
      const got = await safeGet(url, accept, FEED_LIMIT, ctl.signal, url.hostname.replace(/^www\./, ""));
      const parsed = parseFeed(got.body.toString("utf8"), website || url.origin);
      return { ...parsed, feed: { kind: parsed.kind, url: url.href } };
    }
    if (!website) throw new Error("Enter the shop feed address");
    const store = checkWebsite(website);
    const url = new URL("/products.json?limit=250", store.origin);
    const got = await safeGet(url, "application/json", FEED_LIMIT, ctl.signal, store.hostname.replace(/^www\./, ""));
    const parsed = parseFeed(got.body.toString("utf8"), store.origin);
    return { ...parsed, feed: { kind: parsed.kind, url: url.href } };
  } finally {
    clearTimeout(timer);
  }
}

/** Offers on the official website's home page (empty when it cannot be read). */
export async function fetchWebsiteOffers(website: string | undefined, checkedAt: string, timeoutMs = 15_000): Promise<Offer[]> {
  if (!website) return [];
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const url = checkWebsite(website);
    const got = await safeGet(url, "text/html,application/xhtml+xml", 1_500_000, ctl.signal, url.hostname.replace(/^www\./, ""));
    return websiteOffers(got.body.toString("utf8"), got.url, checkedAt);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/** Responsys supplemental table import file (one row per product). */
export function responsysCsv(products: Product[]) {
  const cols = ["PRODUCT_ID", "TITLE", "PRODUCT_URL", "IMAGE_URL", "PRICE", "SALE_PRICE", "CURRENCY", "AVAILABILITY", "CATEGORY", "BRAND"];
  const cell = (v: unknown) => {
    const s = v === undefined || v === null ? "" : String(v);
    // Spreadsheet formulas are neutralised; quotes are doubled.
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const rows = products.map((p) => [p.id, p.title, p.url, p.image, p.price, p.salePrice, p.currency, p.availability.toUpperCase(), p.category, p.brand].map(cell).join(","));
  return [cols.join(","), ...rows].join("\r\n") + "\r\n";
}

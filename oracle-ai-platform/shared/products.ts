// A company's product catalogue (from its online shop feed or an uploaded file) and the offers
// published on its website or in that feed. Prices, products and offers are only ever copied
// from those sources, never invented, and always shown with the date they were checked.

export type Availability = "in_stock" | "out_of_stock" | "preorder" | "unknown";

export interface Product {
  id: string;
  title: string;
  description?: string;
  /** Product page on the official shop (HTTPS). */
  url: string;
  /** Product image (HTTPS). */
  image?: string;
  price?: number;
  /** Lower price shown by the shop (a sale). */
  salePrice?: number;
  currency?: string;
  availability: Availability;
  brand?: string;
  category?: string;
}

export interface Offer {
  id: string;
  title: string;
  /** The offer text exactly as published (website), or the sale price from the feed. */
  text: string;
  url: string;
  source: "website" | "feed";
  productId?: string;
  checkedAt: string;
}

export type FeedKind = "merchant" | "shopify" | "csv" | "json";

export interface Catalog {
  feed: { kind: FeedKind; url?: string; fileName?: string } | null;
  products: Product[];
  offers: Offer[];
  checkedAt: string | null;
  /** Products skipped (no HTTPS link, no title, over the limit). */
  skipped: number;
  /** Categories with product counts, largest first. */
  categories: { name: string; count: number }[];
}

/** Prices older than this are flagged; check the website before sending. */
export const PRICE_FRESH_HOURS = 24;

export function isStale(checkedAt: string | null | undefined, now = Date.now()) {
  if (!checkedAt) return true;
  return now - Date.parse(checkedAt) > PRICE_FRESH_HOURS * 3600_000;
}

const SYMBOL: Record<string, string> = { AUD: "A$", USD: "US$", NZD: "NZ$", CAD: "C$", EUR: "€", GBP: "£", BRL: "R$", JPY: "¥", INR: "₹", SGD: "S$" };

export function money(v: number | undefined, currency?: string) {
  if (v === undefined || !Number.isFinite(v)) return "";
  const c = (currency || "").toUpperCase();
  const n = v.toLocaleString("en-AU", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  return `${SYMBOL[c] || (c ? c + " " : "")}${n}`;
}

export function onSale(p: Product) {
  return p.salePrice !== undefined && p.price !== undefined && p.salePrice < p.price;
}

export function discountPct(p: Product) {
  return onSale(p) ? Math.round((1 - p.salePrice! / p.price!) * 100) : 0;
}

/** "A$79 (was A$99)" or "A$99". */
export function priceText(p: Product) {
  if (onSale(p)) return `${money(p.salePrice, p.currency)} (was ${money(p.price, p.currency)})`;
  return money(p.price, p.currency);
}

export type PickGoal = "offers" | "new" | "category" | "manual";

/**
 * Products to feature in an email: in stock only, with a link and image; for "offers" the biggest
 * discounts first, for a category the products in it (sale items first).
 */
export function pickProducts(products: Product[], goal: PickGoal, opts: { category?: string; ids?: string[]; count?: number } = {}) {
  const n = Math.min(Math.max(opts.count || 3, 1), 6);
  const usable = products.filter((p) => p.availability !== "out_of_stock" && p.url);
  if (goal === "manual") return (opts.ids || []).map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p).slice(0, n);
  let list = usable;
  if (goal === "category" && opts.category) list = usable.filter((p) => p.category === opts.category);
  if (goal === "offers") list = usable.filter(onSale).sort((a, b) => discountPct(b) - discountPct(a));
  else list = [...list].sort((a, b) => Number(onSale(b)) - Number(onSale(a)) || Number(!!b.image) - Number(!!a.image));
  return list.slice(0, n);
}

export function categoriesOf(products: Product[]) {
  const m = new Map<string, number>();
  for (const p of products) if (p.category) m.set(p.category, (m.get(p.category) || 0) + 1);
  return [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 30);
}

/* ---------------- Product and offer blocks in emails ---------------- */

/** A product as copied into an email at the time it was added (price as listed then). */
export interface ProductSnap {
  id: string;
  title: string;
  url: string;
  image?: string;
  price?: number;
  salePrice?: number;
  currency?: string;
  category?: string;
}

export interface ProductBlockData {
  checkedAt: string;
  goal: PickGoal;
  category?: string;
  items: ProductSnap[];
}

export interface OfferStamp {
  id: string;
  checkedAt: string;
  source: Offer["source"];
}

export const PICK_LABEL: Record<PickGoal, string> = {
  offers: "Biggest savings",
  new: "Featured products",
  category: "From one category",
  manual: "Chosen by hand",
};

const https = (u: unknown) => typeof u === "string" && /^https:\/\/[^\s"'<>]+$/i.test(u);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined);

export function snap(p: Product): ProductSnap {
  return {
    id: p.id,
    title: p.title,
    url: p.url,
    ...(p.image ? { image: p.image } : {}),
    ...(p.price !== undefined ? { price: p.price } : {}),
    ...(p.salePrice !== undefined ? { salePrice: p.salePrice } : {}),
    ...(p.currency ? { currency: p.currency } : {}),
    ...(p.category ? { category: p.category } : {}),
  };
}

export function writeProductBlock(d: ProductBlockData) {
  return JSON.stringify({ ...d, items: d.items.slice(0, 6) });
}

/** Reads a product block safely: only HTTPS links and images, at most 6 products. */
export function readProductBlock(s: string | undefined): ProductBlockData | null {
  if (!s) return null;
  try {
    const d = JSON.parse(s);
    if (!d || !Array.isArray(d.items)) return null;
    const items: ProductSnap[] = d.items
      .filter((x: any) => x && typeof x.title === "string" && https(x.url))
      .slice(0, 6)
      .map((x: any) => ({
        id: String(x.id || x.url).slice(0, 200),
        title: String(x.title).slice(0, 200),
        url: x.url,
        ...(https(x.image) ? { image: x.image } : {}),
        ...(num(x.price) !== undefined ? { price: num(x.price) } : {}),
        ...(num(x.salePrice) !== undefined ? { salePrice: num(x.salePrice) } : {}),
        ...(typeof x.currency === "string" ? { currency: x.currency.slice(0, 3).toUpperCase() } : {}),
        ...(typeof x.category === "string" ? { category: x.category.slice(0, 80) } : {}),
      }));
    const goal: PickGoal = ["offers", "new", "category", "manual"].includes(d.goal) ? d.goal : "manual";
    return {
      checkedAt: typeof d.checkedAt === "string" ? d.checkedAt : "",
      goal,
      ...(typeof d.category === "string" ? { category: d.category } : {}),
      items,
    };
  } catch {
    return null;
  }
}

export function readOfferStamp(s: string | undefined): OfferStamp | null {
  if (!s) return null;
  try {
    const d = JSON.parse(s);
    return d && typeof d.checkedAt === "string"
      ? { id: String(d.id || ""), checkedAt: d.checkedAt, source: d.source === "feed" ? "feed" : "website" }
      : null;
  } catch {
    return null;
  }
}

/** "8 Dec 2026" */
export function shortDate(iso: string) {
  const t = Date.parse(iso);
  return Number.isFinite(t)
    ? new Date(t).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })
    : "";
}

/**
 * What changed in the shop since a product block was made: products now out of stock or gone,
 * and prices that are different today.
 */
export function blockDrift(block: ProductBlockData, current: Product[]) {
  const byId = new Map(current.map((p) => [p.id, p]));
  const gone: string[] = [],
    soldOut: string[] = [],
    repriced: string[] = [];
  for (const it of block.items) {
    const p = byId.get(it.id);
    if (!p) gone.push(it.title);
    else if (p.availability === "out_of_stock") soldOut.push(it.title);
    else if (p.price !== it.price || p.salePrice !== it.salePrice) repriced.push(it.title);
  }
  return { gone, soldOut, repriced };
}

/* ---------------- Product pages (Infinity) and product audiences (Unity) ---------------- */

/** "/products/blue-tent" from a full address or a page path; lower case, no trailing slash. */
export function pagePath(v: string) {
  let p = v.trim();
  try {
    if (/^https?:\/\//i.test(p)) p = new URL(p).pathname;
  } catch {
    /* keep as is */
  }
  p = p.split(/[?#]/)[0]!.replace(/\/+$/, "").toLowerCase();
  return p || "/";
}

export type PageInsight = "sold_out_traffic" | "sale_low_traffic" | "popular" | "steady";

export interface ProductPageRow {
  product: Product;
  page: string;
  key: string;
  /** Page views, or sessions where the data has events only. */
  views: number;
  sessions: number | null;
  conversion: number | null;
  insight: PageInsight;
}

/**
 * Website pages that are product pages in the catalogue, with what to do about each: sold-out
 * products that still get visits, products on sale that few people see, and the most viewed ones.
 */
export function productPages(
  pages: { key: string; label: string; values: Record<string, number | null> }[],
  products: Product[],
) {
  const byPath = new Map<string, Product>();
  for (const p of products) byPath.set(pagePath(p.url), p);
  // One measure for every page: page views when every product page has them in the page report,
  // otherwise sessions (data with website events only), so shares compare like with like.
  const matched = pages.filter((e) => byPath.has(pagePath(e.label)) && pagePath(e.label) !== "/");
  const measure: "views" | "sessions" = matched.length && matched.every((e) => (e.values.views || 0) > 0) ? "views" : "sessions";
  const traffic = (v: Record<string, number | null>) => v[measure] || 0;
  const rows: Omit<ProductPageRow, "insight">[] = [];
  for (const e of pages) {
    const product = byPath.get(pagePath(e.label));
    if (!product || pagePath(e.label) === "/") continue;
    rows.push({
      product,
      page: e.label,
      key: e.key,
      views: traffic(e.values),
      sessions: e.values.sessions ?? null,
      conversion: e.values.conversion ?? null,
    });
  }
  const sorted = [...rows].sort((a, b) => b.views - a.views);
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)]!.views : 0;
  // "Popular": the most viewed third of the products people can buy.
  const buyable = sorted.filter((r) => r.product.availability !== "out_of_stock");
  const top = new Set(buyable.slice(0, Math.max(1, Math.ceil(buyable.length / 3))).map((r) => r.key));
  const out: ProductPageRow[] = sorted.map((r) => ({
    ...r,
    insight:
      r.product.availability === "out_of_stock" && r.views > 0
        ? "sold_out_traffic"
        : onSale(r.product) && r.views <= median && sorted.length > 1
          ? "sale_low_traffic"
          : top.has(r.key)
            ? "popular"
            : "steady",
  }));
  const allViews = pages.reduce((t, e) => t + traffic(e.values), 0);
  const productViews = rows.reduce((t, r) => t + r.views, 0);
  return {
    rows: out,
    measure,
    pagesChecked: pages.length,
    productViews,
    share: allViews ? productViews / allViews : null,
    soldOutViews: out.filter((r) => r.insight === "sold_out_traffic").reduce((t, r) => t + r.views, 0),
  };
}

export interface ProductAudience {
  id: string;
  name: string;
  who: string;
  /** Plain words for the Audience Builder (the AI maps them to this source's fields). */
  request: string;
  activation: string;
  size: { products: number; onSale: number };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Audience ideas from the catalogue: interest in a category, sale seekers, sold-out interest. */
export function productAudiences(c: Pick<Catalog, "products" | "categories">, brand: string): ProductAudience[] {
  const out: ProductAudience[] = [];
  for (const cat of c.categories.slice(0, 4)) {
    const items = c.products.filter((p) => p.category === cat.name);
    const sale = items.filter(onSale).length;
    out.push({
      id: "cat:" + cat.name,
      name: `${cat.name} browsers`,
      who: `Viewed ${cat.name} products in the last 30 days and did not buy`,
      request: `People who viewed ${cat.name} product pages in the last 30 days and did not purchase, with email consent`,
      activation: sale
        ? `Email "Picked for you: ${cat.name}", leading with ${sale === 1 ? "the one item on sale" : `the ${Math.min(sale, 3)} biggest savings`}`
        : `Email "Picked for you: ${cat.name}" with ${plural(Math.min(items.length, 3), "in-stock product")}`,
      size: { products: items.length, onSale: sale },
    });
  }
  const saleAll = c.products.filter(onSale);
  if (saleAll.length)
    out.push({
      id: "sale",
      name: "Deal seekers",
      who: "Opened or clicked a sale email in the last 90 days",
      request: "People who clicked a sale or offer email in the last 90 days, with email consent",
      activation: `Email the ${Math.min(saleAll.length, 6)} biggest savings in the ${brand} shop, with the current website offer`,
      size: { products: saleAll.length, onSale: saleAll.length },
    });
  const sold = c.products.filter((p) => p.availability === "out_of_stock");
  if (sold.length)
    out.push({
      id: "soldout",
      name: "Waiting for stock",
      who: "Viewed a product that is now out of stock",
      request: "People who viewed a product page in the last 14 days and did not purchase, with email consent",
      activation: `Back-in-stock alert, with in-stock alternatives from the same category meanwhile (${plural(sold.length, "product")} out of stock)`,
      size: { products: sold.length, onSale: 0 },
    });
  return out;
}

/**
 * Product pages used in synthetic sample data when a shop feed is connected: one on sale, one out
 * of stock (if any) and one popular in-stock product, so every product insight can be shown.
 */
export function sampleProductPaths(c: Pick<Catalog, "products">) {
  const ps = c.products.filter((p) => p.url);
  const picks = [
    ps.find((p) => onSale(p) && p.availability !== "out_of_stock"),
    ps.find((p) => p.availability === "out_of_stock"),
    ps.find((p) => !onSale(p) && p.availability !== "out_of_stock" && p.image),
    ...ps,
  ].filter((p): p is Product => !!p);
  const out: string[] = [];
  for (const p of picks) {
    const path = pagePath(p.url);
    if (path !== "/" && !out.includes(path)) out.push(path);
    if (out.length === 3) break;
  }
  return out;
}

/** The catalogue as an approved document for AI answers and drafts (only facts from the feed). */
export function catalogDocument(c: Catalog, brand = "The company") {
  if (!c.products?.length && !c.offers?.length) return null;
  const sale = c.products.filter(onSale).sort((a, b) => discountPct(b) - discountPct(a));
  const sold = c.products.filter((p) => p.availability === "out_of_stock").length;
  const lines = [
    `${brand} online shop: ${c.products.length} products in ${c.categories.length} categories, ${sale.length} on sale, ${sold} out of stock (checked ${c.checkedAt || "unknown"}).`,
    c.categories.length ? `Largest categories: ${c.categories.slice(0, 8).map((x) => `${x.name} (${x.count})`).join(", ")}.` : "",
    ...c.offers.slice(0, 6).map((o) => `Offer "${o.title}": ${o.text} (${o.url})`),
    ...sale.slice(0, 8).map((p) => `On sale: ${p.title} ${priceText(p)} (${p.url})`),
    "Prices and offers may only be quoted exactly as listed here, with the date they were checked.",
  ].filter(Boolean);
  return {
    id: "shop-catalogue",
    title: `${brand}: products and offers from the shop feed`,
    content: lines.join("\n").slice(0, 4000),
  };
}

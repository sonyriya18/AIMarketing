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

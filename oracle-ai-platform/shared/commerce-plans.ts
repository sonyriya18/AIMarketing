// Plan listings on an Oracle Commerce storefront home page (for example Amil Dental's "Para você,
// CPF" and "Para sua empresa, CNPJ" plan cards). Names, coverage lines, labels and prices are copied
// as the website publishes them; the price arithmetic is the one the website's own template does.
// Pure functions with no imports: the platform keeps an identical copy in shared/commerce-plans.ts.

export interface PlanListing {
  collectionId: string;
  /** The listing's own tab label, e.g. "Para você, CPF". */
  group: string;
  /** The listing shown first to consumers. */
  consumer: boolean;
  /** The website divides the stored price by this to show it (12 = yearly price shown per month). */
  divisor: number;
  labels: { button: string; priceFrom: string; pricePer: string };
  /** Payment lines; a line with a price key shows that price first. */
  payments: { text: string; key?: string; divisor?: number }[];
  /** "pessoas" when the card lists the price for each group size. */
  rangeUnit: string;
  currency: { symbol: string; locale: string };
}

export interface CommercePlan {
  id: string;
  name: string;
  url: string;
  group: string;
  coverage: string;
  features: string[];
  procedures: string;
  priceFrom: string;
  /** Lowest published price, formatted as the website shows it, e.g. "R$42,42". */
  price: string;
  value: number;
  pricePer: string;
  payments: string[];
  button: string;
  /** The group size the lowest price applies to, e.g. "3–19". */
  band: string;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#160': ' ' };
export function plainText(value: string): string {
  return value
    .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#?\w+);/g, (m, e: string) => ENTITIES[e.toLowerCase()] ?? (/^#\d+$/.test(e) ? String.fromCharCode(Number(e.slice(1))) : m))
    .replace(/\s+/g, ' ')
    .trim();
}

type Json = Record<string, unknown>;

/** The visible plan listings on a storefront home page (page JSON from /ccstore/v1/pages/home), consumer listing first. */
export function planListings(raw: string): PlanListing[] {
  let page: unknown;
  try { page = JSON.parse(raw); } catch { return []; }
  const widgets: Json[] = [];
  let currency = { symbol: '', locale: '' };
  const visit = (value: unknown, depth = 0) => {
    if (!value || typeof value !== 'object' || depth > 14) return;
    const node = value as Json;
    if (typeof node.collectionId === 'string' && typeof node.templateSrc === 'string' && node.hidden !== true && node.isPreview !== true) widgets.push(node);
    const group = node.defaultPriceListGroup as Json | undefined;
    const cur = group && typeof group === 'object' ? (group.currency as Json | undefined) : undefined;
    if (!currency.symbol && cur && typeof cur.symbol === 'string') currency = { symbol: cur.symbol.slice(0, 5), locale: typeof group!.locale === 'string' ? group!.locale : '' };
    if (!currency.locale && typeof node.locale === 'string' && /^[a-z]{2}([-_][A-Z]{2})?$/.test(node.locale)) currency.locale = node.locale;
    for (const item of Object.values(node)) if (typeof item === 'object') visit(item, depth + 1);
  };
  visit(page);
  if (!currency.symbol) return [];
  const locale = currency.locale.replace('_', '-') || 'en-US';
  const out: PlanListing[] = [];
  for (const widget of widgets) {
    const id = widget.collectionId as string;
    const t = (widget.templateSrc as string).replace(/<svg\b[\s\S]*?<\/svg>/gi, '');
    const at = t.search(/price:\s*\(?\s*minimum\.card\b/);
    if (!/^[\w-]{1,80}$/.test(id) || at < 0 || !/x_precoNormativa/.test(t) || out.some((l) => l.collectionId === id)) continue;
    const pick = (re: RegExp, text: string, fallback: string) => plainText(text.match(re)?.[1] ?? '').replace(/:$/, '').trim().slice(0, 60) || fallback;
    const before = t.slice(Math.max(0, at - 700), at);
    const froms = [...before.matchAll(/<p>\s*([^<]{2,40}?)\s*:?\s*<\/p>/g)];
    const divisor = Number(t.slice(at).match(/^price:\s*\(?\s*minimum\.card\s*\/\s*(\d{1,2})/)?.[1] ?? 1) || 1;
    // Payment lines inside the card's payment area (amounts come from the same price table).
    const start = t.indexOf('payment-icn', at);
    const end = start < 0 ? -1 : (() => { const e = t.slice(start).search(/class="(portes|vidas)"|<!--\s*ko\s+ifnot/); return e < 0 ? start + 3000 : start + e; })();
    const payments: PlanListing['payments'] = [];
    if (start >= 0) for (const m of t.slice(start, end).matchAll(/<span>([\s\S]*?)<\/span>/g)) {
      const expr = m[1]!.match(/price:\s*\(?\s*minimum\.(\w+)\s*(?:\/\s*(\d{1,2}))?/);
      const text = plainText(m[1]!.replace(/<bold\b[\s\S]*?<\/bold>/gi, ' ')).slice(0, 80);
      if (text) payments.push({ text, ...(expr ? { key: expr[1], divisor: Number(expr[2] ?? 1) || 1 } : {}) });
      if (payments.length >= 4) break;
    }
    out.push({
      collectionId: id,
      group: pick(/<button[^>]*class="[^"]*\bselected\b[^"]*"[^>]*>([^<]{2,80})<\/button>/i, t, id),
      consumer: /cpfProducts\(\)\s*==\s*true/.test(t),
      divisor,
      labels: {
        button: pick(/class="credenciada"[\s\S]*?<span>([^<]{2,60})<\/span>/i, t, ''),
        priceFrom: froms.length ? plainText(froms[froms.length - 1]![1]!).replace(/:$/, '') : '',
        pricePer: pick(/^[\s\S]{0,600}?<span class="text">([^<]{2,40})<\/span>/, t.slice(at), ''),
      },
      payments,
      rangeUnit: pick(/class="vidas"[\s\S]{0,600}?\+\s*'\s*([a-zà-úç]{3,20})\s*'/i, t, ''),
      currency: { symbol: currency.symbol, locale },
    });
  }
  return out.sort((a, b) => Number(b.consumer) - Number(a.consumer)).slice(0, 4);
}

/** The storefront address that lists a plan listing's products with the fields the cards need. */
export function plansUrl(listing: PlanListing, origin: string): string {
  const fields = 'items.id,items.displayName,items.x_nameHomeB2C,items.x_homeDescription,items.x_precoNormativa,items.route,items.active';
  return new URL(`/ccstore/v1/products?categoryId=${encodeURIComponent(listing.collectionId)}&fields=${fields}&limit=12`, origin).href;
}

/** Plan cards from a listing's products: same-site links only; inactive or unpriced plans are skipped. */
export function commercePlans(raw: string, listing: PlanListing, origin: string): CommercePlan[] {
  let items: unknown;
  try { items = (JSON.parse(raw) as { items?: unknown }).items; } catch { return []; }
  if (!Array.isArray(items)) return [];
  const site = new URL(origin).origin;
  const money = (value: number) => `${listing.currency.symbol}${value.toLocaleString(listing.currency.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const valid = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 1_000_000;
  const out: CommercePlan[] = [];
  for (const item of items.slice(0, 12) as Json[]) {
    if (!item || item.active === false || typeof item.route !== 'string' || typeof item.x_precoNormativa !== 'string') continue;
    const name = plainText(String(item.x_nameHomeB2C || item.displayName || '')).slice(0, 180);
    let url: URL;
    try { url = new URL(item.route, site); if (url.origin !== site || url.protocol !== 'https:') continue; } catch { continue; }
    let table: { ranges?: { min?: number; max?: number; prices?: Record<string, number> }[]; minimum?: Record<string, number> };
    try { table = JSON.parse(item.x_precoNormativa); } catch { continue; }
    const min = table.minimum ?? {};
    if (!name || !valid(min.card)) continue;
    const html = typeof item.x_homeDescription === 'string' ? item.x_homeDescription.slice(0, 4000) : '';
    const value = Math.round((min.card / listing.divisor) * 100) / 100;
    const ranges = (table.ranges ?? []).filter((r) => r && Number.isInteger(r.min) && Number.isInteger(r.max) && valid(r.prices?.card));
    const range = ranges.find((r) => r.prices!.card === min.card);
    const payments = listing.payments.flatMap((p) => {
      if (!p.key) return [p.text];
      const amount = min[p.key];
      return valid(amount) ? [`${money(amount / (p.divisor ?? 1))} ${p.text}`] : [];
    });
    if (listing.rangeUnit) for (const r of ranges.slice(0, 3)) payments.push(`${r.min} a ${r.max} ${listing.rangeUnit}: ${money(r.prices!.card! / listing.divisor)}`);
    out.push({
      id: `${listing.collectionId}:${url.pathname}`.slice(0, 100),
      name,
      url: url.href,
      group: listing.group,
      coverage: plainText(html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '').slice(0, 200),
      features: [...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => plainText(m[1]!).slice(0, 160)).filter(Boolean).slice(0, 8),
      procedures: plainText(html.replace(/<p\b[\s\S]*?<\/p>|<ul\b[\s\S]*?<\/ul>/gi, ' ')).slice(0, 80),
      priceFrom: listing.labels.priceFrom,
      price: money(value),
      value,
      pricePer: listing.labels.pricePer,
      payments: payments.slice(0, 4),
      button: listing.labels.button,
      band: range ? `${range.min}–${range.max}` : '',
    });
  }
  return out.slice(0, 8);
}

/** Benefit cards a storefront publishes (e.g. member benefits), copied as written. */
export function commerceBenefits(raw: string, landingUrl: string): { title: string; text: string; url: string; audience: 'members' | 'unspecified' }[] {
  const found: { title: string; text: string; url: string; audience: 'members' | 'unspecified' }[] = [];
  const visit = (value: unknown, depth = 0) => {
    if (!value || typeof value !== 'object' || depth > 12) return;
    const node = value as Json;
    if (node.hidden === true || node.isPreview === true) return;
    for (const [key, item] of Object.entries(node)) {
      if (key === 'benefitsCardsConfiguration' && typeof item === 'string' && item.length < 30_000) {
        try {
          const cards = JSON.parse(item.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_m, s: string) => JSON.stringify(s.replace(/\\'/g, "'"))));
          const target = typeof node.benefitsSectionCTALink === 'string' ? new URL(node.benefitsSectionCTALink, landingUrl).href : landingUrl;
          const context = [node.benefitsSectionTitle, node.benefitsSectionTitleMobile].filter((v) => typeof v === 'string').join(' ');
          if (Array.isArray(cards)) for (const card of cards) {
            const title = plainText(String(card?.['1'] ?? '')).slice(0, 180);
            const text = plainText(String(card?.['2'] ?? '')).slice(0, 1200);
            if (!title || text.length < 12 || /\$\{|data-bind|<%|\{\{/.test(text)) continue;
            const url = new URL(typeof card['3'] === 'string' && /^[\w-]+$/.test(card['3']) ? `${target}#${card['3']}` : target, landingUrl);
            if (url.origin !== new URL(landingUrl).origin) continue;
            const audience = /quem é|por ser|somente.*(cliente|beneficiário)|existing members|members only/i.test(`${context} ${text}`) ? 'members' : 'unspecified';
            if (!found.some((f) => f.title === title)) found.push({ title, text, url: url.href, audience });
          }
        } catch { /* An unreadable configuration contributes nothing. */ }
      } else if (typeof item === 'object') visit(item, depth + 1);
    }
  };
  try { visit(JSON.parse(raw)); } catch { /* Not page JSON. */ }
  return found.slice(0, 8);
}

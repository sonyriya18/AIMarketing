import { createHash } from 'node:crypto';
import type { WebsiteOffer } from '../../../shared/business/offers';

const clean = (value: string) => value.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[^]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const promotion = /\b(oferta|desconto|promoção|promocao|discount|offer|cashback|grátis|gratis|free)\b|condições exclusivas/i;

/** Copy published offer blocks verbatim. Never execute storefront configuration or infer missing terms. */
export function websiteOffers(raw: string, sourceUrl: string, landingUrl: string, checkedAt: string, commerce = false): WebsiteOffer[] {
  const found: WebsiteOffer[] = [];
  const add = (title: string, text: string, target = landingUrl, audienceContext = '') => {
    title = clean(title); text = clean(text);
    if (!promotion.test(`${title} ${text}`) || !title || title.length > 180 || text.length < 20 || text.length > 1200 || /\$\{|data-bind|<%|\{\{/.test(text)) return;
    let url: URL;
    try { url = new URL(target, landingUrl); if (url.origin !== new URL(landingUrl).origin || url.protocol !== 'https:') return; } catch { return; }
    const id = createHash('sha256').update(`${landingUrl}:${title}:${text}`).digest('hex').slice(0, 24);
    if (!found.some((item) => item.id === id)) found.push({ id, title, text, sourceUrl, landingUrl: url.href, checkedAt, audience: /quem é|por ser|somente.*(cliente|beneficiário)|existing members|members only/i.test(`${audienceContext} ${text}`) ? 'members' : 'unspecified' });
  };
  if (commerce) {
    // Oracle Commerce benefit cards are public, structured promotional copy. This is data parsing, not eval.
    const visit = (value: unknown, depth = 0) => {
      if (!value || typeof value !== 'object' || depth > 12) return;
      if ((value as Record<string, unknown>).hidden === true || (value as Record<string, unknown>).isPreview === true) return;
      for (const [key, item] of Object.entries(value)) {
        if (key === 'benefitsCardsConfiguration' && typeof item === 'string' && item.length < 30_000) {
          try {
            const cards = JSON.parse(item.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_m, s: string) => JSON.stringify(s.replace(/\\'/g, "'"))));
            const widget = value as Record<string, unknown>;
            const destination = typeof widget.benefitsSectionCTALink === 'string' ? new URL(widget.benefitsSectionCTALink, landingUrl).href : landingUrl;
            const audienceContext = [widget.benefitsSectionTitle, widget.benefitsSectionTitleMobile].filter((v) => typeof v === 'string').join(' ');
            if (Array.isArray(cards)) for (const card of cards) if (typeof card['1'] === 'string' && typeof card['2'] === 'string') add(card['1'], card['2'], typeof card['3'] === 'string' && /^[\w-]+$/.test(card['3']) ? `${destination}#${card['3']}` : destination, audienceContext);
          } catch { /* Unreadable configurations contribute no offers. */ }
        } else if (typeof item === 'object') visit(item, depth + 1);
      }
    };
    try { visit(JSON.parse(raw)); } catch { /* No structured public offers. */ }
  } else {
    const html = raw.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<!--[^]*?-->/g, '');
    for (const block of html.matchAll(/<(article|section)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
      const heading = block[2]!.match(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i)?.[1];
      if (heading) add(heading, block[2]!);
    }
  }
  return found.slice(0, 8);
}

type PlanListing = { collectionId: string; labels: { button: string; priceFrom: string; pricePer: string; card: string; boletoMonthly: string; boletoAnnual: string }; currency: { symbol: string; locale: string } };

/**
 * Find the plan listing on an Oracle Commerce home page: the visible product-collection widget
 * (the consumer one first) and the labels its own template prints next to each plan.
 */
export function planListing(raw: string): PlanListing | null {
  let page: unknown;
  try { page = JSON.parse(raw); } catch { return null; }
  const widgets: Record<string, unknown>[] = [];
  let currency = { symbol: '', locale: '' };
  const visit = (value: unknown, depth = 0) => {
    if (!value || typeof value !== 'object' || depth > 14) return;
    const node = value as Record<string, unknown>;
    if (typeof node.collectionId === 'string' && typeof node.templateSrc === 'string' && node.hidden !== true && node.isPreview !== true) widgets.push(node);
    const group = node.defaultPriceListGroup as Record<string, unknown> | undefined;
    const cur = group && typeof group === 'object' ? group.currency as Record<string, unknown> | undefined : undefined;
    if (!currency.symbol && cur && typeof cur.symbol === 'string') currency = { symbol: cur.symbol.slice(0, 5), locale: typeof group!.locale === 'string' ? group!.locale : '' };
    if (!currency.locale && typeof node.locale === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(node.locale)) currency.locale = node.locale;
    for (const item of Object.values(node)) if (typeof item === 'object') visit(item, depth + 1);
  };
  visit(page);
  const plans = widgets.filter((w) => /^[\w-]{1,80}$/.test(w.collectionId as string) && /x_precoNormativa|minimum\.card/.test(w.templateSrc as string));
  // The consumer listing is the one shown first ("Para você"); otherwise the first plan listing.
  const widget = plans.find((w) => /cpfProducts\(\)\s*==\s*true/.test(w.templateSrc as string)) ?? plans[0];
  if (!widget || !currency.symbol) return null;
  const t = (widget.templateSrc as string).replace(/<svg\b[\s\S]*?<\/svg>/gi, '').replace(/<!--(?!\s*\/?ko)[\s\S]*?-->/g, '');
  const pick = (re: RegExp, fallback: string) => clean(t.match(re)?.[1] ?? '').slice(0, 60) || fallback;
  return {
    collectionId: widget.collectionId as string,
    currency: { symbol: currency.symbol, locale: currency.locale.replace('_', '-') || 'en-US' },
    labels: {
      button: pick(/class="credenciada"[\s\S]*?<span>([^<]{2,60})<\/span>/i, 'View plan'),
      priceFrom: pick(/<p>\s*(a partir de|from)\s*:?\s*<\/p>/i, 'From'),
      pricePer: pick(/minimum\.card\s*\/\s*12[\s\S]*?<span class="text">([^<]{2,40})<\/span>/i, 'per month'),
      card: pick(/class="card"[\s\S]*?<span>([^<]{2,60})<\/span>/i, ''),
      boletoMonthly: pick(/boletocarencia\s*\/\s*12[\s\S]*?<\/bold>\s*([^<]{2,60}<p>[^<]{2,60})<\/p>/i, ''),
      boletoAnnual: pick(/price:\s*minimum\.boleto\s*,[\s\S]*?<\/bold>\s*([^<]{2,60})<\/span>/i, ''),
    },
  };
}

/**
 * Turn the products of a plan listing into plan-card offers. Names, coverage lines and prices are
 * copied as published; the price is the lowest published card price per month, as the site shows it.
 */
export function planOffers(raw: string, listing: PlanListing, sourceUrl: string, landingUrl: string, checkedAt: string): WebsiteOffer[] {
  let items: unknown;
  try { items = (JSON.parse(raw) as { items?: unknown }).items; } catch { return []; }
  if (!Array.isArray(items)) return [];
  const origin = new URL(landingUrl).origin;
  const money = (value: number) => `${listing.currency.symbol}${value.toLocaleString(listing.currency.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const found: WebsiteOffer[] = [];
  for (const item of items.slice(0, 12) as Record<string, unknown>[]) {
    if (!item || item.active === false || typeof item.route !== 'string' || typeof item.x_precoNormativa !== 'string') continue;
    const name = clean(String(item.x_nameHomeB2C || item.displayName || '')).slice(0, 180);
    let url: URL;
    try { url = new URL(item.route, origin); if (url.origin !== origin) continue; } catch { continue; }
    let table: { ranges?: { min?: number; max?: number; prices?: Record<string, number> }[]; minimum?: Record<string, number> };
    try { table = JSON.parse(item.x_precoNormativa); } catch { continue; }
    const min = table.minimum ?? {};
    const valid = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 1_000_000;
    if (!name || !valid(min.card)) continue;
    const html = typeof item.x_homeDescription === 'string' ? item.x_homeDescription.slice(0, 4000) : '';
    const coverage = clean(html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '').slice(0, 200);
    const features = [...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => clean(m[1]!).slice(0, 160)).filter(Boolean).slice(0, 8);
    const procedures = clean(html.replace(/<p\b[\s\S]*?<\/p>|<ul\b[\s\S]*?<\/ul>/gi, ' ')).slice(0, 80);
    const range = (table.ranges ?? []).find((r) => r?.prices?.card === min.card);
    const band = range && Number.isInteger(range.min) && Number.isInteger(range.max) ? `${range.min}–${range.max}` : '';
    const price = money(min.card / 12);
    const { labels } = listing;
    const payments = [
      labels.card,
      labels.boletoMonthly && valid(min.boletocarencia) ? `${money(min.boletocarencia / 12)} ${labels.boletoMonthly}` : '',
      labels.boletoAnnual && valid(min.boleto) ? `${money(min.boleto)} ${labels.boletoAnnual}` : '',
    ].filter(Boolean);
    const plan = { coverage, features, procedures, priceFrom: labels.priceFrom, price, pricePer: labels.pricePer, payments, button: labels.button, band };
    const text = [coverage, features.join(' · '), procedures, `${labels.priceFrom} ${price} ${labels.pricePer}`].filter(Boolean).join(' · ').slice(0, 1200);
    const id = createHash('sha256').update(`${url.href}:${name}:${price}`).digest('hex').slice(0, 24);
    if (!found.some((offer) => offer.id === id)) found.push({ id, title: name, text, sourceUrl, landingUrl: url.href, checkedAt, audience: 'unspecified', plan });
  }
  return found.slice(0, 6);
}

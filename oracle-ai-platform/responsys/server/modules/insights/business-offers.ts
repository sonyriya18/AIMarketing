import { createHash } from 'node:crypto';
import type { WebsiteOffer } from '../../../shared/business/offers';
import { commercePlans, planListings, plansUrl } from '../../../shared/business/commerce-plans';
export { plansUrl };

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

/** Plan cards from one storefront plan listing, as offers (names, coverage and prices as published). */
export function planOffers(raw: string, listing: PlanListing, sourceUrl: string, landingUrl: string, checkedAt: string): WebsiteOffer[] {
  return commercePlans(raw, listing, landingUrl).map((p) => ({
    id: createHash('sha256').update(`${p.url}:${p.name}:${p.price}`).digest('hex').slice(0, 24),
    title: p.name,
    text: [p.coverage, p.features.join(' · '), p.procedures, [p.priceFrom, p.price, p.pricePer].filter(Boolean).join(' ')].filter(Boolean).join(' · ').slice(0, 1200),
    sourceUrl, landingUrl: p.url, checkedAt, audience: 'unspecified' as const,
    plan: { coverage: p.coverage, features: p.features, procedures: p.procedures, priceFrom: p.priceFrom, price: p.price, pricePer: p.pricePer, payments: p.payments, button: p.button, band: p.band, group: p.group },
  }));
}

const money = (value: number, currency: string, locale: string) => {
  try { return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value); } catch { return `${currency} ${value.toFixed(2)}`; }
};
const lang = (html: string) => html.match(/<html\b[^>]*\blang=["']([a-z]{2}(?:-[A-Za-z]{2})?)["']/i)?.[1] ?? 'en';

/**
 * Products a website publishes as structured data (schema.org Product with a price) or, for a
 * Shopify store, in its public product list. Names, links and prices are copied as listed.
 */
export function productOffers(html: string, pageUrl: string, checkedAt: string, shopifyJson?: string): WebsiteOffer[] {
  const origin = new URL(pageUrl).origin;
  const found: WebsiteOffer[] = [];
  const add = (name: string, link: string, price: number | undefined, currency: string, category: string, sale?: number) => {
    name = clean(name).slice(0, 180);
    let url: URL;
    try { url = new URL(link, origin); if (url.origin !== origin || url.protocol !== 'https:') return; } catch { return; }
    if (!name || price === undefined || !Number.isFinite(price) || price <= 0 || !/^[A-Z]{3}$/.test(currency)) return;
    const shown = money(sale !== undefined && sale < price ? sale : price, currency, lang(html));
    const payments = sale !== undefined && sale < price ? [`Was ${money(price, currency, lang(html))}`] : [];
    const id = createHash('sha256').update(`${url.href}:${name}:${shown}`).digest('hex').slice(0, 24);
    if (found.some((o) => o.id === id) || found.length >= 6) return;
    found.push({ id, title: name, text: `${category ? `${clean(category).slice(0, 80)} · ` : ''}${shown}`, sourceUrl: pageUrl, landingUrl: url.href, checkedAt, audience: 'unspecified',
      plan: { coverage: clean(category).slice(0, 200), features: [], procedures: '', priceFrom: '', price: shown, pricePer: '', payments, button: 'View product', band: '', group: 'Products' } });
  };
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try { data = JSON.parse(m[1]!); } catch { continue; }
    const visit = (v: unknown, depth = 0) => {
      if (!v || typeof v !== 'object' || depth > 6) return;
      if (Array.isArray(v)) { v.forEach((x) => visit(x, depth + 1)); return; }
      const o = v as Record<string, unknown>;
      const type = ([] as unknown[]).concat(o['@type']);
      if (type.includes('Product') && typeof o.name === 'string') {
        const offer = ([] as unknown[]).concat(o.offers ?? [])[0] as Record<string, unknown> | undefined;
        const price = Number(offer?.price ?? offer?.lowPrice);
        add(o.name, String(o.url || offer?.url || ''), Number.isFinite(price) ? price : undefined, String(offer?.priceCurrency || ''), typeof o.category === 'string' ? o.category : '');
      }
      for (const key of ['@graph', 'itemListElement', 'item', 'mainEntity']) if (o[key]) visit(o[key], depth + 1);
    };
    visit(data);
  }
  if (shopifyJson && found.length < 6) {
    const currency = html.match(/Shopify\.currency\s*=\s*\{[^}]*"active"\s*:\s*"([A-Z]{3})"/)?.[1] ?? '';
    try {
      const products = (JSON.parse(shopifyJson) as { products?: Record<string, unknown>[] }).products ?? [];
      for (const p of products.slice(0, 30)) {
        const v = (p.variants as Record<string, unknown>[] | undefined)?.find((x) => x.available !== false);
        if (!v || typeof p.handle !== 'string' || !/^[\w-]+$/.test(p.handle)) continue;
        const price = Number(v.price), was = Number(v.compare_at_price);
        add(String(p.title || ''), `/products/${p.handle}`, Number.isFinite(was) && was > price ? was : price, currency, String(p.product_type || ''), Number.isFinite(was) && was > price ? price : undefined);
      }
    } catch { /* Not a public product list. */ }
  }
  return found;
}

export { planListings };
type PlanListing = import('../../../shared/business/commerce-plans').PlanListing;

/** Card groups for pages the website links to (no prices): brand pages, news articles, other key pages. */
export const PAGE_GROUPS = { brands: 'Brands', news: 'Latest news', pages: 'Pages' } as const;
const BRAND_PATH = /^\/(our-)?brands?\/[a-z0-9-]{2,60}\/?$/i;
const NEWS_PATH = /^\/(news|news-and-media|newsroom|media|blog|blogs|stories|insights|articles|noticias|imprensa|press-releases)\/[a-z0-9-]{8,160}\/?$/i;
const SKIP_PATH = /(^|\/)(home|index|contact|contact-us|contato|fale-conosco|careers?|jobs|vagas|trabalhe-conosco|privacy[a-z-]*|privacidade|terms[a-z-]*|termos[a-z-]*|legal|cookies?[a-z-]*|login|log-in|signin|sign-in|register|account|my-account|conta|cart|carrinho|checkout|search|busca|sitemap[a-z.]*|accessibility|acessibilidade|investors?|investor-relations|investidores|ri|about|about-us|sobre|quem-somos|news|news-and-media|newsroom|media|blog|blogs|press|imprensa|faq|help|ajuda|wp-admin|wp-login\.php|feed|tag|author)(\/|$)/i;
const GENERIC_TEXT = /^(learn more|read more|find out more|see more|view more|more|explore|shop now|saiba mais|leia mais|ver mais|veja mais|click here|here|menu|close|open|next|previous|skip to content)$/i;

const decodeEntities = (v: string) => v.replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n: string) => Number(n) <= 0x10ffff ? String.fromCodePoint(Number(n)) : ' ').replace(/&quot;/g, '"').replace(/&apos;|&rsquo;|&lsquo;/g, '’').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const textOf = (v: string) => decodeEntities(clean(v)).replace(/\s+/g, ' ').trim();
const meta = (html: string, names: string[]) => {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = tag.match(/\b(?:name|property)=["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (key && names.includes(key)) { const v = tag.match(/\bcontent=["']([^"']*)["']/i)?.[1]; if (v && textOf(v)) return textOf(v); }
  }
  return '';
};

/** Same-site links on the home page that may become cards, in page order (pure; no fetching). */
export function pageCandidates(html: string, pageUrl: string): { url: string; text: string; group: string }[] {
  const origin = new URL(pageUrl).origin;
  const body = html.replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[^]*?-->/g, ' ');
  const navs = [...body.matchAll(/<(nav|header)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => m[2]!).join(' ');
  const out: { url: string; text: string; group: string }[] = [];
  const take = (part: string, navOnly: boolean) => {
    for (const m of part.matchAll(/<a\b[^>]*href=["']([^"'#?]+)["'][^>]*>([\s\S]{1,4000}?)<\/a>/gi)) {
      let url: URL;
      try { url = new URL(decodeEntities(m[1]!), origin); } catch { continue; }
      if (url.origin !== origin || url.protocol !== 'https:' || /\.(pdf|jpe?g|png|gif|webp|zip|xml|json|docx?|xlsx?)$/i.test(url.pathname)) continue;
      const path = url.pathname.replace(/\/+$/, '') || '/';
      const text = textOf(m[2]!).slice(0, 120);
      const group = BRAND_PATH.test(path) ? PAGE_GROUPS.brands : NEWS_PATH.test(path) ? PAGE_GROUPS.news : PAGE_GROUPS.pages;
      if (group === PAGE_GROUPS.pages && (!navOnly || path === '/' || SKIP_PATH.test(path) || path.split('/').length > 3)) continue;
      if (out.some((c) => c.url.replace(/\/+$/, '') === `${origin}${path}`)) continue;
      out.push({ url: `${origin}${path}`, text: GENERIC_TEXT.test(text) ? '' : text, group });
    }
  };
  take(navs, true);
  take(body, false);
  // At most 8 brands, 6 news articles and 6 key pages are read.
  const limit: Record<string, number> = { [PAGE_GROUPS.brands]: 8, [PAGE_GROUPS.news]: 6, [PAGE_GROUPS.pages]: 6 };
  return out.filter((c) => (limit[c.group] = (limit[c.group] ?? 0) - 1) >= 0);
}

/**
 * Cards for pages the website itself links to: the page's own title and description, its link and
 * a "learn more" button. Pages that redirect to the home page or repeat another card are dropped.
 */
export function pageCards(pages: { candidate: { url: string; text: string; group: string }; url: string; html: string }[], homeUrl: string, homeHtml: string, checkedAt: string): WebsiteOffer[] {
  const home = new URL(homeUrl);
  const homeDescription = meta(homeHtml, ['description', 'og:description']);
  const siteName = meta(homeHtml, ['og:site_name']);
  const language = lang(homeHtml).slice(0, 2).toLowerCase();
  const found: WebsiteOffer[] = [];
  const count: Record<string, number> = {};
  for (const page of pages) {
    let url: URL;
    try { url = new URL(page.url); } catch { continue; }
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (url.origin !== home.origin || path === '/' || /^\/(home|index(\.html?)?)$/i.test(path) || found.some((o) => o.landingUrl === url.href)) continue;
    const group = page.candidate.group;
    if ((count[group] ?? 0) >= 6) continue;
    const h1 = page.html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
    const ownTitle = meta(page.html, ['og:title']) || (h1 ? textOf(h1) : '') || textOf(page.html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '');
    // News link text is often a whole teaser; the article's own title is clearer there.
    let title = group === PAGE_GROUPS.news ? ownTitle || page.candidate.text : page.candidate.text || ownTitle;
    if (siteName) title = title.replace(new RegExp(`\\s*[|–—-]\\s*${siteName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'), '');
    title = title.replace(/\s*[|–—]\s*[^|–—]{2,40}$/, '').trim().slice(0, 120);
    let description = meta(page.html, ['description', 'og:description']);
    if (description === homeDescription) description = '';
    if (!description) description = (page.html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/gi) ?? []).map(textOf).find((p) => p.length >= 60 && p.length <= 400) ?? '';
    if (!title || title.length < 2 || !description || found.some((o) => o.title === title)) continue;
    const button = group === PAGE_GROUPS.news ? (language === 'pt' ? 'Leia mais' : language === 'es' ? 'Leer más' : 'Read more') : (language === 'pt' ? 'Saiba mais' : language === 'es' ? 'Más información' : 'Learn more');
    count[group] = (count[group] ?? 0) + 1;
    found.push({
      id: createHash('sha256').update(`${url.href}:${title}`).digest('hex').slice(0, 24),
      title, text: description.slice(0, 1200), sourceUrl: url.href, landingUrl: url.href, checkedAt, audience: 'unspecified',
      plan: { coverage: description.slice(0, 200), features: [], procedures: '', priceFrom: '', price: '', pricePer: '', payments: [], button, band: '', group },
    });
  }
  const order: string[] = [PAGE_GROUPS.news, PAGE_GROUPS.brands, PAGE_GROUPS.pages];
  return found.sort((a, b) => order.indexOf(a.plan!.group!) - order.indexOf(b.plan!.group!));
}

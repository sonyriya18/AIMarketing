import { z } from 'zod';

/** A plan card copied from the official website's own plan listing (words and prices as published). */
export const WebsitePlanSchema = z.object({
  coverage: z.string().max(200),
  features: z.array(z.string().max(160)).max(8),
  procedures: z.string().max(80),
  priceFrom: z.string().max(40),
  price: z.string().max(40),
  pricePer: z.string().max(40),
  payments: z.array(z.string().max(160)).max(4),
  button: z.string().max(60),
  band: z.string().max(40),
  /** The website's own listing label, e.g. "Para você, CPF" or "Para sua empresa, CNPJ"; "Products" for priced products. */
  group: z.string().max(80).optional(),
}).strict();
export type WebsitePlan = z.infer<typeof WebsitePlanSchema>;

export const WebsiteOfferSchema = z.object({
  id: z.string().max(100), title: z.string().max(180), text: z.string().max(1200),
  sourceUrl: z.string().url().max(2000), landingUrl: z.string().url().max(2000),
  checkedAt: z.string().datetime(), audience: z.enum(['members', 'unspecified']),
  plan: WebsitePlanSchema.optional(),
}).strict();
export type WebsiteOffer = z.infer<typeof WebsiteOfferSchema>;

/** Campaign strategies that may include a published website offer. */
export const OFFER_STRATEGIES = ['welcome', 'reengage', 'revenue', 'winback', 'engagement', 'cart', 'retention'];
/** Strategies sent to prospects or lapsed contacts: member-only offers never go to them. */
const PROSPECTS = ['reengage', 'revenue', 'winback', 'engagement', 'cart'];

export function usableWebsiteOffer(offer: WebsiteOffer, strategy: string, now = Date.now()): boolean {
  const age = now - Date.parse(offer.checkedAt);
  return OFFER_STRATEGIES.includes(strategy) && age >= 0 && age < 24 * 60 * 60_000
    && !(PROSPECTS.includes(strategy) && offer.audience === 'members')
    // Current members (retention) get member offers only, not plans to buy.
    && !(strategy === 'retention' && offer.audience !== 'members');
}

/** Card groups that are not price plans, and how the picker names them. */
const CARD_LABELS: Record<string, string> = { Products: 'Website product cards', Brands: 'Website brand cards', 'Latest news': 'Website news cards: latest articles', Pages: 'Website page cards: key pages' };

/** True for website cards without a published price (brand, news and page cards). */
export function isPageCard(offer: WebsiteOffer): boolean {
  return Boolean(offer.plan) && !offer.plan!.price;
}

/** Picker choices that include several offers at once. */
export const PLAN_CARDS = '__plans';
export const ALL_ELIGIBLE = '__all';

/** The plan or product listings among the usable offers, in website order (consumer listing first). */
export function planGroups(offers: WebsiteOffer[], strategy: string, now = Date.now()): { id: string; label: string; count: number }[] {
  const out: { id: string; label: string; count: number }[] = [];
  for (const offer of offers) {
    if (!offer.plan || !usableWebsiteOffer(offer, strategy, now)) continue;
    const group = offer.plan.group ?? '';
    const hit = out.find((g) => g.id === `${PLAN_CARDS}:${group}`);
    if (hit) hit.count = Math.min(hit.count + 1, 6);
    else out.push({ id: `${PLAN_CARDS}:${group}`, label: group, count: 1 });
  }
  const plans = out.filter((g) => !CARD_LABELS[g.label]).length;
  return out.map((g) => ({ ...g, label: CARD_LABELS[g.label] ? `${CARD_LABELS[g.label]} (${g.count})` : `Website plan cards${g.label && plans > 1 ? `: ${g.label}` : ''} (${g.count})` }));
}

/**
 * The offers a picker choice stands for: none, one offer, the cards of one plan listing, or all
 * eligible offers (the first listing's cards plus the other offers this audience may receive).
 */
export function offersForChoice(offers: WebsiteOffer[], choice: string, strategy: string, now = Date.now()): WebsiteOffer[] {
  const usable = offers.filter((offer) => usableWebsiteOffer(offer, strategy, now));
  const firstGroup = usable.find((offer) => offer.plan)?.plan?.group ?? '';
  if (choice === PLAN_CARDS || choice.startsWith(`${PLAN_CARDS}:`)) {
    const group = choice === PLAN_CARDS ? firstGroup : choice.slice(PLAN_CARDS.length + 1);
    return usable.filter((offer) => offer.plan && (offer.plan.group ?? '') === group).slice(0, 6);
  }
  if (choice === ALL_ELIGIBLE) return usable.filter((offer) => !offer.plan || (offer.plan.group ?? '') === firstGroup).slice(0, 6);
  return usable.filter((offer) => offer.id === choice).slice(0, 1);
}

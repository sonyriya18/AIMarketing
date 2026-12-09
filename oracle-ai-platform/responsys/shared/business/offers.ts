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
}).strict();
export type WebsitePlan = z.infer<typeof WebsitePlanSchema>;

export const WebsiteOfferSchema = z.object({
  id: z.string().max(100), title: z.string().max(180), text: z.string().max(1200),
  sourceUrl: z.string().url().max(2000), landingUrl: z.string().url().max(2000),
  checkedAt: z.string().datetime(), audience: z.enum(['members', 'unspecified']),
  plan: WebsitePlanSchema.optional(),
}).strict();
export type WebsiteOffer = z.infer<typeof WebsiteOfferSchema>;

export function usableWebsiteOffer(offer: WebsiteOffer, strategy: string, now = Date.now()): boolean {
  const age = now - Date.parse(offer.checkedAt);
  return ['welcome', 'reengage'].includes(strategy) && age >= 0 && age < 24 * 60 * 60_000
    && !(strategy === 'reengage' && offer.audience === 'members');
}

/** Picker choices that include several offers at once. */
export const PLAN_CARDS = '__plans';
export const ALL_ELIGIBLE = '__all';

/** The offers a picker choice stands for: none, one offer, all plan cards, or all eligible offers. */
export function offersForChoice(offers: WebsiteOffer[], choice: string, strategy: string, now = Date.now()): WebsiteOffer[] {
  const usable = offers.filter((offer) => usableWebsiteOffer(offer, strategy, now));
  if (choice === PLAN_CARDS) return usable.filter((offer) => offer.plan).slice(0, 6);
  if (choice === ALL_ELIGIBLE) return usable.slice(0, 6);
  return usable.filter((offer) => offer.id === choice).slice(0, 1);
}

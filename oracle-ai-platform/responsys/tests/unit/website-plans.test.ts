import { describe, expect, it } from 'vitest';
import { planListing, planOffers } from '../../server/modules/insights/business-offers';
import { ALL_ELIGIBLE, PLAN_CARDS, offersForChoice, WebsiteOfferSchema, type WebsiteOffer } from '../../shared/business/offers';
import { withWebsiteOffers, journeyEmailTemplates } from '../../src/content/journeyTemplates';
import { EmailContentSchema } from '../../shared/contracts/drafts';
// Loaded at run time: the email builder uses browser types the server type check does not include.
const engine = '../../src/utils/rplEngine';

// Synthetic storefront in the shape of an Oracle Commerce home page (fictional plans and prices).
const card = (min: number, max: number, price: number) => ({ index: 0, min, max, prices: { card: price, boleto: price, cardcarencia: price * 1.1, boletocarencia: price * 1.1 } });
const template = (cpf: boolean) => `<!--ko if : $data.cpfProducts() == ${cpf}--><div class="credenciada"><button><svg><circle/></svg><span>Encontre seu dentista</span></button></div>
<!--ko if: minimum.card --><p>a partir de:</p><span data-bind="currency: {price: minimum.card/12}"></span><p class="price-detail"><span class="text">por mês/vida</span></p><!--/ko-->
<div class="card"><svg></svg><span>Parcelado no cartão de crédito</span></div>
<div class="prices"><span><bold data-bind="currency: {price: (minimum.boletocarencia / 12 )}"></bold> No boleto mensal <p>(pagamento contínuo)</p></span></div>
<div class="prices"><span><bold data-bind="currency: {price: minimum.boleto, currencyObj: x}"></bold> No boleto anual</span></div> x_precoNormativa`;
const home = JSON.stringify({
  data: { global: { site: { priceListGroup: { defaultPriceListGroup: { locale: 'pt_BR', currency: { currencyCode: 'BRL', symbol: 'R$' } } } } } },
  regions: [{ widgets: [
    { id: 'w1', collectionId: 'business-plans', templateSrc: template(false) },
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
const landing = 'https://dental.example.com/';
const checkedAt = new Date().toISOString();

describe('website plan cards', () => {
  const listing = planListing(home)!;
  const plans = planOffers(products, listing, 'https://dental.example.com/ccstore/v1/products?categoryId=consumer-plans', landing, checkedAt);
  const member: WebsiteOffer = { id: 'm1', title: 'Members benefit', text: 'Members only: pharmacy discount for existing members.', sourceUrl: landing, landingUrl: landing, checkedAt, audience: 'members' };
  const promo: WebsiteOffer = { id: 'p1', title: 'Free cleaning', text: 'Free cleaning on the first visit for new customers.', sourceUrl: landing, landingUrl: landing, checkedAt, audience: 'unspecified' };

  it('reads the consumer plan listing and the labels its own template prints', () => {
    expect(listing.collectionId).toBe('consumer-plans');
    expect(listing.currency).toEqual({ symbol: 'R$', locale: 'pt-BR' });
    expect(listing.labels).toEqual({ button: 'Encontre seu dentista', priceFrom: 'a partir de', pricePer: 'por mês/vida', card: 'Parcelado no cartão de crédito', boletoMonthly: 'No boleto mensal (pagamento contínuo)', boletoAnnual: 'No boleto anual' });
    expect(planListing('{bad')).toBeNull();
  });

  it('copies plan names, coverage and published prices; skips off-site, inactive and unreadable plans', () => {
    expect(plans).toHaveLength(1);
    const [plan] = plans;
    expect(WebsiteOfferSchema.safeParse(plan).success).toBe(true);
    expect(plan!.title).toBe('Basic PF');
    expect(plan!.landingUrl).toBe('https://dental.example.com/plano/basic-pf/1');
    expect(plan!.plan).toEqual({ coverage: 'Nacional | de 1 a 19 vidas', features: ['Canal', 'Siso'], procedures: '+200 procedimentos', priceFrom: 'a partir de', price: 'R$40,00', pricePer: 'por mês/vida', payments: ['Parcelado no cartão de crédito', 'R$45,00 No boleto mensal (pagamento contínuo)', 'R$480,00 No boleto anual'], button: 'Encontre seu dentista', band: '3–19' });
    expect(plan!.text).toContain('a partir de R$40,00 por mês/vida');
  });

  it('offers plan cards, all eligible offers or one offer, and keeps member-only offers out of re-engagement', () => {
    const all = [...plans, promo, member];
    expect(offersForChoice(all, PLAN_CARDS, 'reengage').map((o) => o.id)).toEqual([plans[0]!.id]);
    expect(offersForChoice(all, ALL_ELIGIBLE, 'reengage').map((o) => o.id)).toEqual([plans[0]!.id, 'p1']);
    expect(offersForChoice(all, ALL_ELIGIBLE, 'welcome').map((o) => o.id)).toEqual([plans[0]!.id, 'p1', 'm1']);
    expect(offersForChoice(all, 'm1', 'reengage')).toEqual([]);
    expect(offersForChoice(all, 'p1', 'reengage').map((o) => o.id)).toEqual(['p1']);
    expect(offersForChoice(all, PLAN_CARDS, 'engagement')).toEqual([]);
    expect(offersForChoice(all, '', 'reengage')).toEqual([]);
  });

  it('puts plan cards in valid email content with links to the official plan page', async () => {
    const { buildEmailRpl } = await import(/* @vite-ignore */ engine);
    const base = journeyEmailTemplates('dental').find((t) => t.journeyCampaignId === 'dental-reengage-initial')!;
    const enriched = withWebsiteOffers(base, offersForChoice([...plans, promo], ALL_ELIGIBLE, 'reengage'), 'reengage');
    const email = enriched.email!;
    expect(EmailContentSchema.safeParse(email).success).toBe(true);
    expect(email.planCards).toHaveLength(1);
    expect(email.planCards![0]!.url).toBe(plans[0]!.landingUrl);
    expect(email.highlightLabel).toBe('Free cleaning');
    expect(email.ctaLink).toBe('WEBSITE_OFFER');
    expect(email.legal).toContain('Basic PF (a partir de R$40,00 por mês/vida)');
    expect(enriched.openLift).toBe(0);
    const html = buildEmailRpl(email, { mode: 'rpl' });
    expect(html).toContain('data-plan-cards="true"');
    expect(html).toContain('R$40,00');
    expect(html).toContain('href="https://dental.example.com/plano/basic-pf/1"');
    expect(html).toContain('Encontre seu dentista');
    expect(withWebsiteOffers(base, [], 'reengage')).toBe(base);
  });
});

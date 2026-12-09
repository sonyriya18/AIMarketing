import { describe, expect, it } from 'vitest';
import { DraftContentSchema, validateDraft } from '../../shared/contracts/drafts';

// Products from the company's shop feed, shared by the platform: shown with their listed prices,
// checked like any other link, and flagged when the prices are more than a day old.
const engine = '../../src/utils/rplEngine';
const templates = '../../src/data/amilTemplates';

const products = [
  { id: 'T1', title: 'Trail Tent 2P', url: 'https://shop.test/products/trail-tent-2p', image: 'https://shop.test/t1.jpg', price: 399, salePrice: 299, currency: 'AUD' },
  { id: 'J1', title: 'Rain Jacket', url: 'https://shop.test/products/rain-jacket', price: 180, currency: 'AUD' },
];

async function sampleEmail() {
  const { AMIL_TEMPLATES } = await import(/* @vite-ignore */ templates);
  return { ...AMIL_TEMPLATES.find((t: any) => t.email)!.email };
}

describe('shop products in Responsys emails', () => {
  it('renders product cards with sale and list prices and the date checked', async () => {
    const { buildEmailRpl } = await import(/* @vite-ignore */ engine);
    const email = { ...(await sampleEmail()), products, productsTitle: 'On sale now', productsCheckedAt: '2026-12-08T09:00:00Z' };
    const html = buildEmailRpl(email, { mode: 'rpl' });
    expect(html).toContain('data-shop-products="true"');
    expect(html).toContain('A$299');
    expect(html).toContain('A$399');
    expect(html).toContain('Save 25%');
    expect(html).toContain('https://shop.test/products/rain-jacket');
    expect(html).toContain('as listed on shop.test on 8 Dec 2026');
  });

  it('renders nothing extra without products', async () => {
    const { buildEmailRpl } = await import(/* @vite-ignore */ engine);
    expect(buildEmailRpl(await sampleEmail(), { mode: 'rpl' })).not.toContain('data-shop-products');
  });

  it('accepts only https products and warns about old prices and other domains', async () => {
    const email = { ...(await sampleEmail()), products, productsCheckedAt: '2020-01-01T00:00:00Z' };
    const base = { sms: { text: 'Hi' }, push: { title: 't', body: 'b', link: 'L', button1: '', button2: '', imageUrl: '' } };
    expect(() => DraftContentSchema.parse({ ...base, email: { ...email, products: [{ ...products[0], url: 'javascript:alert(1)' }] } })).toThrow();
    const content = DraftContentSchema.parse({ ...base, email });
    const v = validateDraft(content, { knownTokens: [], allowedLinkDomains: ['example.com'] });
    expect(v.warnings.some((w) => w.field === 'products')).toBe(true);
    expect(v.warnings.some((w) => /shop\.test is not in the account's allowed link domains/.test(w.message))).toBe(true);
  });
});

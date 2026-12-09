import { describe, expect, it } from 'vitest';
import { pageCandidates, pageCards } from '../../server/modules/insights/business-offers';
import { ALL_ELIGIBLE, PLAN_CARDS, offersForChoice, planGroups, WebsiteOfferSchema } from '../../shared/business/offers';
import { journeyEmailTemplates, withWebsiteOffers } from '../../src/content/journeyTemplates';
import { EmailContentSchema } from '../../shared/contracts/drafts';

const engine = '../../src/utils/rplEngine';
const home = `<!doctype html><html lang="en"><head><meta name="description" content="Group home description"><meta property="og:site_name" content="Example Group"></head><body>
<header><nav><a href="/">Home</a><a href="/services/home-loans">Home loans</a><a href="/careers">Careers</a><a href="/contact">Contact</a><a href="/sustainability">Sustainability</a>
<a href="/brand/alpha">Alpha</a><a href="/brand/beta">Beta</a><a href="https://other.example.org/x">Partner</a></nav></header>
<main><a href="/news/group-opens-new-store-in-sydney" class="news"><div><img src="/a.jpg" alt=""></div><div>3 December 2026 Group opens new store in Sydney and more teaser text</div></a>
<a href="/news">All news</a><a href="/files/report.pdf">Report</a></main></body></html>`;
const page = (title: string, description: string) => `<html><head><meta property="og:title" content="${title} | Example Group"><meta name="description" content="${description}"></head><body><h1>${title}</h1></body></html>`;

describe('website page cards (brands, news and key pages, no prices)', () => {
  it('finds same-site brand, news and key-page links and skips utility pages', () => {
    const c = pageCandidates(home, 'https://www.example.com/');
    expect(c.map((x) => [x.group, x.url])).toEqual([
      ['Pages', 'https://www.example.com/services/home-loans'],
      ['Pages', 'https://www.example.com/sustainability'],
      ['Brands', 'https://www.example.com/brand/alpha'],
      ['Brands', 'https://www.example.com/brand/beta'],
      ['Latest news', 'https://www.example.com/news/group-opens-new-store-in-sydney'],
    ]);
  });

  it('builds cards from each page\'s own title and description and drops links that go back to the home page', () => {
    const c = pageCandidates(home, 'https://www.example.com/');
    const pages = [
      { candidate: c[0]!, url: c[0]!.url, html: page('Home loans', 'Compare our home loan options and find one that suits you.') },
      { candidate: c[1]!, url: c[1]!.url, html: page('Sustainability', 'Group home description') },
      { candidate: c[2]!, url: 'https://www.example.com/home', html: home },
      { candidate: c[3]!, url: c[3]!.url, html: page('Beta', 'Beta is our specialist delivery brand for partners.') },
      { candidate: c[4]!, url: c[4]!.url, html: page('Group opens new store in Sydney', 'The new store opened this week with local partners.') },
    ];
    const cards = pageCards(pages, 'https://www.example.com/', home, '2026-12-09T00:00:00.000Z');
    // Sustainability repeats the home description and has no paragraph, so it is left out; Alpha redirected home.
    expect(cards.map((o) => [o.plan!.group, o.title, o.plan!.button])).toEqual([
      ['Latest news', 'Group opens new store in Sydney', 'Read more'],
      ['Brands', 'Beta', 'Learn more'],
      ['Pages', 'Home loans', 'Learn more'],
    ]);
    expect(cards.every((o) => o.plan!.price === '' && o.audience === 'unspecified' && WebsiteOfferSchema.safeParse(o).success)).toBe(true);
    expect(cards[2]!.text).toBe('Compare our home loan options and find one that suits you.');
  });

  it('gives each card group its own option and renders cards without prices in the email', async () => {
    const c = pageCandidates(home, 'https://www.example.com/');
    const cards = pageCards([
      { candidate: c[4]!, url: c[4]!.url, html: page('Group opens new store in Sydney', 'The new store opened this week with local partners.') },
      { candidate: c[3]!, url: c[3]!.url, html: page('Beta', 'Beta is our specialist delivery brand for partners.') },
      { candidate: c[0]!, url: c[0]!.url, html: page('Home loans', 'Compare our home loan options and find one that suits you.') },
    ], 'https://www.example.com/', home, new Date().toISOString());
    expect(planGroups(cards, 'engagement').map((g) => g.label)).toEqual(['Website news cards: latest articles (1)', 'Website brand cards (1)', 'Website page cards: key pages (1)']);
    expect(offersForChoice(cards, `${PLAN_CARDS}:Brands`, 'engagement').map((o) => o.title)).toEqual(['Beta']);
    expect(offersForChoice(cards, ALL_ELIGIBLE, 'engagement').map((o) => o.title)).toEqual(['Group opens new store in Sydney']);
    const { buildEmailRpl } = await import(/* @vite-ignore */ engine);
    const base = journeyEmailTemplates('dental').find((t) => t.journeyCampaignId === 'dental-reengage-initial')!;
    const email = withWebsiteOffers(base, offersForChoice(cards, `${PLAN_CARDS}:Pages`, 'engagement'), 'engagement').email!;
    expect(EmailContentSchema.safeParse(email).success).toBe(true);
    expect(email.ctaText).toBe('Find out more');
    expect(email.legal).toContain('Home loans https://www.example.com/services/home-loans');
    expect(email.legal).not.toContain('()');
    const html = buildEmailRpl(email, { mode: 'rpl' });
    expect(html).toContain('href="https://www.example.com/services/home-loans"');
    expect(html).toContain('Content as published on example.com');
    expect(html).not.toContain('Prices as published');
    expect(html).not.toContain('&#9906;');
  });
});

describe('preview links', () => {
  it('opens the website offer page for WEBSITE_OFFER and the official website for other link-table names', async () => {
    const { renderRpl, previewLinkFor } = await import(/* @vite-ignore */ engine);
    const email = { planCards: [{ url: 'https://www.example.com/news/a' }], legal: '' };
    const linkFor = previewLinkFor(email, { domain: 'www.example.com' });
    const html = renderRpl(`<a href="\${clickthrough('WEBSITE_OFFER')}">a</a><a href="\${clickthrough('PREFERENCES')}">b</a>`, {}, { linkFor });
    expect(html).toBe('<a href="https://www.example.com/news/a">a</a><a href="https://www.example.com/">b</a>');
    expect(renderRpl(`<a href="\${clickthrough('X')}">x</a>`, {})).toBe('<a href="#X">x</a>');
    expect(previewLinkFor({ legal: 'Published offer: Free cleaning: text https://www.example.com/offer. Retrieved' }, { domain: 'example.com' })('WEBSITE_OFFER')).toBe('https://www.example.com/offer');
  });
});

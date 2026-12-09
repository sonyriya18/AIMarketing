import { describe, expect, it } from 'vitest';
import { JourneyRecordSchema, JourneySchema, journeyFor } from '../../shared/scenario/journeys';
import { STRATEGY_KEYS } from '../../shared/scenario/strategies';
import { EmailContentSchema } from '../../shared/contracts/drafts';
import { journeyEmailTemplates } from '../../src/content/journeyTemplates';
import { packFor } from '../../src/content/packs';
import { buildFlow } from '../../src/features/planner/flow';
import type { Account } from '../../src/lib/types';

describe('strategy-specific email journeys', () => {
  it.each(STRATEGY_KEYS)('recommends exactly two campaigns and valid consent filters for %s', (key) => {
    const journey = JourneySchema.parse(journeyFor(key, 'dental'));
    expect(journey.campaigns.map((c) => c.role)).toEqual(['initial', 'follow_up']);
    expect(journey.filters).toContainEqual(expect.objectContaining({ field: 'CONTACTS_LIST.EMAIL_PERMISSION_STATUS_', condition: "= 'I'", source: 'standard' }));
    expect(journey.filters).toContainEqual(expect.objectContaining({ field: 'CONTACTS_LIST.EMAIL_DELIVERABILITY_STATUS_', condition: "= 'D'", source: 'standard' }));
    expect(journey.exclusions.some((c) => c.field.includes('SUPPRESS_FLAG'))).toBe(true);
    expect(journey.entry.filter((r) => r.field.startsWith('PET_')).every((r) => r.source === 'custom')).toBe(true);
  });
  it('changes entry and exclusion rules between prospects and new members', () => {
    const discovery = journeyFor('engagement', 'dental'), welcome = journeyFor('welcome', 'dental');
    expect(discovery.entry.some((r) => r.field.includes('LEAD_STATUS'))).toBe(true);
    expect(welcome.entry.some((r) => r.field.includes('ENROLLED_AT'))).toBe(true);
    expect(welcome.entry.some((r) => r.field.includes('MEMBER_STATUS') && r.condition === "= 'ACTIVE'")).toBe(true);
    expect(discovery.exclusions).not.toEqual(welcome.exclusions);
  });
  it('keeps flow campaign names, timing and branches aligned with the recommendations', () => {
    const journey = journeyFor('engagement', 'dental');
    const flow = buildFlow({ audienceName: 'Prospects', suppressionRule: 'Opt-in and deliverable', first: 'email', followUp: 'email', waitDays: journey.waitDays, decisionMetric: journey.decision, firstName: journey.campaigns[0].name, followUpName: journey.campaigns[1].name });
    expect(flow.main.find((n) => n.id === 'first')?.title).toBe(journey.campaigns[0].name);
    expect(flow.no[0]!.title).toBe(journey.campaigns[1].name);
    expect(flow.decision.title).toBe('Clicked?');
  });
  it('retains the selected campaign and criteria in validated draft metadata', () => {
    const journey = journeyFor('engagement', 'dental');
    const record = { ...journey, selectedCampaignId: journey.campaigns[1].id, selectedTemplateId: 'chosen-template' };
    expect(JourneyRecordSchema.parse(record).exclusions).toEqual(journey.exclusions);
    expect(JourneyRecordSchema.safeParse({ ...record, selectedCampaignId: 'unrelated' }).success).toBe(false);
  });
});

describe('campaign-specific business email templates', () => {
  it('provides separate initial/follow-up templates with valid business email content', () => {
    const templates = journeyEmailTemplates('dental');
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
    for (const key of STRATEGY_KEYS) {
      const journey = journeyFor(key, 'dental');
      const first = templates.filter((t) => t.journeyCampaignId === journey.campaigns[0].id);
      const follow = templates.filter((t) => t.journeyCampaignId === journey.campaigns[1].id);
      expect(first).toHaveLength(2); expect(follow).toHaveLength(2);
      expect(first[0]!.email!.subject).not.toBe(follow[0]!.email!.subject);
      expect(first[0]!.email!.intro).not.toBe(follow[0]!.email!.intro);
    }
    for (const template of templates) {
      expect(EmailContentSchema.safeParse(template.email).success).toBe(true);
      expect(template.email!.statsBand).toBe(false);
      expect(template.email!.highlightType).toBe('none');
      expect(template.openLift).toBe(0);
    }
  });
  it('automatically uses the safe dental pack for Amil and preserves explicit customer example packs', () => {
    const account = { name: 'Amil', brand: {}, contentPack: 'starter' } as Account;
    const pack = packFor(account);
    expect(pack.id).toBe('amil_business');
    expect(pack.brand(account).name).toBe('Amil Dental');
    expect(pack.templates.filter((t) => t.channel === 'Email').every((t) => t.journeyCampaignId)).toBe(true);
    expect(packFor({ ...account, contentPack: 'amil_example' }).id).toBe('amil_example');
    expect(packFor({ ...account, name: 'Another business' }).id).toBe('starter');
    // Endeavour Group (and the earlier "Endeavour Group - DM" account) get the Endeavour Group pack.
    for (const name of ['Endeavour Group', 'Endeavour Group - DM']) {
      const eg = { ...account, name };
      expect(packFor(eg).id).toBe('endeavour_business');
      expect(packFor(eg).brand(eg).name).toBe('Endeavour Group');
      expect(packFor(eg).templates.some((t) => t.id.startsWith('JB-DENTAL'))).toBe(false);
    }
    expect(packFor({ ...account, name: 'Shop', brand: { officialWebsite: 'https://www.endeavourgroup.com.au/' } } as Account).id).toBe('endeavour_business');
  });
  it('writes responsible, age-gated Endeavour Group copy with its own colours', () => {
    const templates = journeyEmailTemplates('liquor').filter((t) => t.email);
    expect(templates.length).toBeGreaterThan(0);
    for (const t of templates) {
      expect(t.id.startsWith('JB-LIQUOR')).toBe(true);
      expect(t.email!.eyebrow).toBe('ENDEAVOUR GROUP');
      expect(JSON.stringify(t.email)).not.toMatch(/Dan Murphy/);
      expect(['green', 'gold']).toContain(t.email!.theme);
      expect(t.email!.legal).toMatch(/under the age of 18/);
      expect(JSON.stringify(t.email)).not.toMatch(/\d+%|\$\d|free delivery/i);
    }
    for (const key of ['engagement', 'reengage', 'welcome'] as const) {
      const j = journeyFor(key, 'liquor');
      expect(j.business).toBe('liquor');
      expect(JSON.stringify([j.entry, j.exclusions])).toMatch(/AGE_VERIFIED|PREFERENCE/);
    }
  });
});

describe('other businesses use their own name and website', () => {
  it('names general journeys and drafts after the account', async () => {
    const { journeyFor } = await import('../../shared/scenario/journeys');
    const { packFor } = await import('../../src/content/packs');
    const plan = journeyFor('engagement', 'general', 'Harbour Insurance');
    expect(plan.campaigns[0].subject).toBe('Discover What Harbour Insurance Offers');
    expect(journeyFor('engagement', 'general').campaigns[0].subject).toBe('Discover What Is Relevant to You');
    const pack = packFor({ name: 'Harbour Insurance', brand: { officialWebsite: 'https://www.harbourinsurance.com.au/' } } as never);
    const draft = pack.templates.find((t) => t.id === 'JB-GENERAL-ENGAGEMENT-INITIAL-STORY')!;
    expect(draft.email!.eyebrow).toBe('HARBOUR INSURANCE');
    expect(draft.email!.intro).toContain('www.harbourinsurance.com.au');
    expect(draft.name).toContain('Harbour Insurance');
  });
});

describe('other businesses follow the profile read from their website', () => {
  const harbour = { name: 'Harbour Insurance', brand: { officialWebsite: 'https://www.harbour-insurance.example/', profile: { industry: 'insurance', primaryColor: '#0e7c86', accentColor: '#f2a900', summary: 'Harbour Insurance protects homes and cars across Australia. Get a quote online.', logo: 'data:image/png;base64,iVBORw0KGgo=' } } } as unknown as Account;

  it('words journeys for the industry, in the account name', () => {
    const plan = journeyFor('cart', 'general', 'Harbour Insurance', 'insurance');
    expect(plan.campaigns[0].subject).toBe('Finish Your Harbour Insurance Quote');
    expect(plan.campaigns[0].cta).toBe('Return to your quote');
    expect(JourneySchema.parse(plan)).toBeTruthy();
    for (const key of STRATEGY_KEYS) expect(JourneySchema.safeParse(journeyFor(key, 'general', 'Harbour Insurance', 'insurance')).success).toBe(true);
  });

  it('builds drafts with industry guide steps, legal line and the website description', () => {
    const pack = packFor(harbour);
    const story = pack.templates.find((t) => t.id === 'JB-GENERAL-RETENTION-INITIAL-STORY')!;
    expect(story.email!.headline).toBe('Your Harbour Insurance Renewal Is Coming Up');
    expect(story.email!.intro).toContain('Harbour Insurance protects homes and cars across Australia.');
    expect(story.email!.intro).toContain('get a quote on www.harbour-insurance.example');
    expect(story.email!.legal).toContain('Product Disclosure Statement');
    const guide = pack.templates.find((t) => t.id === 'JB-GENERAL-ENGAGEMENT-INITIAL-GUIDE')!;
    expect(guide.email!.bullets).toContain('Check what is and is not covered');
    for (const t of pack.templates) if (t.email) expect(EmailContentSchema.safeParse(t.email).success).toBe(true);
  });

  it('uses the website colours (readable under white text) and logo in emails', async () => {
    // Loaded by path so the server typecheck (no DOM types) does not follow it into the browser engine.
    const engine = '../../src/utils/rplEngine';
    const { buildEmailRpl, renderRpl } = await import(/* @vite-ignore */ engine);
    const { readableUnderWhite } = await import('../../src/content/brand');
    const pack = packFor(harbour);
    const kit = pack.brand(harbour);
    expect(kit.colors!.primary).toBe(readableUnderWhite('#0e7c86'));
    expect(kit.domain).toBe('harbour-insurance.example');
    const story = pack.templates.find((t) => t.id === 'JB-GENERAL-ENGAGEMENT-INITIAL-STORY')!;
    const html = renderRpl(buildEmailRpl(story.email!, { mode: 'rpl', brand: kit }), pack.profiles[0]!.data);
    expect(html).toContain(`linear-gradient(135deg,${kit.colors!.primary},${kit.colors!.accent})`);
    expect(html).not.toContain('#1e1b4b');
    expect(html).toContain('<img src="data:image/png;base64,iVBORw0KGgo=" alt="Harbour Insurance"');
    // A light brand colour (yellow) is darkened so white hero text stays readable.
    const yellow = readableUnderWhite('#ffd400');
    const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i]!, 0);
    expect(1.05 / (lum(yellow) + 0.05)).toBeGreaterThanOrEqual(4.5);
    // Endeavour Group and Amil Dental keep their own kits.
    expect(packFor({ name: 'Endeavour Group', brand: { profile: harbour.brand.profile } } as unknown as Account).brand({ name: 'Endeavour Group', brand: { profile: harbour.brand.profile } } as unknown as Account).colors).toBeNull();
  });
});

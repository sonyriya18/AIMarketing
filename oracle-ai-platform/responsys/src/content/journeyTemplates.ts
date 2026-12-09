import { STRATEGY_KEYS, type StrategyKey } from '../../shared/scenario/strategies';
import { journeyFor } from '../../shared/scenario/journeys';
import { AMIL_IMAGES, type AmilTemplate, type CampaignTopic, type EmailContent } from '../data/amilTemplates';
import { usableWebsiteOffer, type WebsiteOffer } from '../../shared/business/offers';
import { industryProfile } from '../../shared/business/industry';

/** Add an explicitly selected website offer without replacing onboarding or response-gated guidance. */
export function withWebsiteOffer(template: AmilTemplate, offer: WebsiteOffer | undefined, strategy: StrategyKey): AmilTemplate {
  return withWebsiteOffers(template, offer ? [offer] : [], strategy);
}

/**
 * Add the selected website offers: plan cards (name, coverage, published price, link to the plan
 * page) and, for other published offers, the offer text. Nothing is added unless it is usable for
 * this strategy's audience and was retrieved within the last day.
 */
export function withWebsiteOffers(template: AmilTemplate, chosen: WebsiteOffer[], strategy: StrategyKey): AmilTemplate {
  const offers = chosen.filter((offer) => usableWebsiteOffer(offer, strategy));
  if (!template.email || !offers.length) return template;
  const plans = offers.filter((offer) => offer.plan);
  const others = offers.filter((offer) => !offer.plan);
  const email = template.email;
  const highlight = others.length === 1
    ? { highlightType: 'offer' as const, highlightLabel: others[0]!.title, highlightValue: others[0]!.text, highlightNote: 'See the official offer for eligibility and full terms.', secondaryText: '' }
    : others.length > 1
      ? { highlightType: 'offer' as const, highlightLabel: 'Published website offers', highlightValue: others.map((o) => `${o.title}: ${o.text}`).join(' ').slice(0, 1200), highlightNote: 'See the official offers for eligibility and full terms.', secondaryText: '' }
      : {};
  const published = offers.map((o) => `${o.title}${o.plan?.price ? ` (${[o.plan.priceFrom, o.plan.price, o.plan.pricePer].filter(Boolean).join(' ')})` : o.plan ? '' : `: ${o.text}`} ${o.landingUrl}`).join('; ');
  const cardsOnly = plans.length > 0 && plans.every((o) => !o.plan!.price);
  const cardGroup = plans[0]?.plan?.group;
  return { ...template, source: `Published website ${cardsOnly ? 'pages' : plans.length ? 'plans' : 'offer'}: ${offers[0]!.sourceUrl}`, email: { ...email,
    ...highlight,
    ...(plans.length ? {
      planCardsCheckedAt: plans[0]!.checkedAt,
      planCards: plans.map((o) => ({ name: o.title, url: o.landingUrl, coverage: o.plan!.coverage, features: o.plan!.features, procedures: o.plan!.procedures, priceFrom: o.plan!.priceFrom, price: o.plan!.price, pricePer: o.plan!.pricePer, payments: o.plan!.payments, button: o.plan!.button })),
    } : {}),
    ctaText: plans.length && !others.length ? (cardsOnly ? (cardGroup === 'Latest news' ? 'Read the latest news' : cardGroup === 'Brands' ? 'Explore our brands' : 'Find out more') : plans.every((o) => o.plan!.group === 'Products') ? 'View these products' : 'View plan details and eligibility') : 'View offer and eligibility', ctaLink: 'WEBSITE_OFFER',
    cta2Text: email.ctaText, cta2Link: email.ctaLink,
    legal: `${email.legal} Published ${offers.length > 1 ? 'offers' : 'offer'}: ${published}. Retrieved ${offers[0]!.checkedAt.slice(0, 10)}. ${cardsOnly ? 'Check the linked pages are current on the official website before launch.' : 'Eligibility, availability and full terms must be checked on the official website before launch.'}`.slice(0, 4000),
  } };
}

const TOPICS: Record<StrategyKey, CampaignTopic> = { engagement: 'promo', revenue: 'promo', welcome: 'welcome', retention: 'prefs', hygiene: 'prefs', reengage: 'winback', cart: 'cart', winback: 'winback' };
const DENTAL_COPY: Record<StrategyKey, [string, string]> = {
  engagement: ['Looking for dentist-network information? Explore the official Amil Dental resources and review the dental-plan information that is relevant to you.', 'Still looking for a dentist? Use the official dentist-network information to explore your next step with Amil Dental.'],
  revenue: ['Explore Amil Dental plan information and review the options that are relevant to you before choosing your next step.', 'Take another look at the official plan information. Use the checklist below to organize your questions before continuing.'],
  welcome: ['Welcome to Amil Dental. Start with the official information about using your plan and finding the right support.', 'Here is a getting-started checklist for your Amil Dental plan. Read the official guidance and find the support information you need.'],
  retention: ['Keep useful Amil Dental plan information close at hand. Explore the official member guidance and support resources.', 'Here are useful plan-support resources and a reminder that you can choose the communications you receive from Amil Dental.'],
  hygiene: ['Choose the Amil Dental communications that are useful to you. Review your email preferences using the link below.', 'You can manage your Amil Dental communication choices whenever your needs change. Here is a guide to reviewing your preferences.'],
  reengage: ['If dental-plan information is still relevant to you, take a fresh look at the official Amil Dental information.', 'Thank you for your interest in Amil Dental information. Here is a next-step guide to exploring the official plan information and choosing your communication preferences.'],
  cart: ['If you started an Amil Dental enrollment and would like to continue, review the official information before taking your next step.', 'Need help with your next enrollment step? Review the official Amil Dental information and available support resources.'],
  winback: ['If you are considering dental-plan options again, explore the current information on the official Amil Dental website.', 'Take your time reviewing the official Amil Dental plan information and choose the next step that is relevant to you.'],
};

// Endeavour Group: corporate updates linking to endeavourgroup.com.au only. Audiences are opted in
// and age-verified; no prices, offers or copy that promotes drinking.
const LIQUOR_COPY: Record<StrategyKey, [string, string]> = {
  engagement: ['Here is the latest news from Endeavour Group, Australia\'s largest retail drinks network and portfolio of licensed hotels.', 'Get to know the retail and hotel brands that make up Endeavour Group, on our official website.'],
  revenue: ['Discover the brands that make up Endeavour Group, from our retail stores to our hotels.', 'A short guide to the Endeavour Group brands, with links to each one on our official website.'],
  welcome: ['Welcome to Endeavour Group updates. Start with who we are and our purpose: to create a more sociable future, together.', 'Here is a short introduction to our purpose, our brands and our team of about 30,000 people.'],
  retention: ['Read how Endeavour Group supports responsible drinking and safer venues across our stores and hotels.', 'Here is our latest sustainability and community update, plus a reminder that you can choose the emails you receive.'],
  hygiene: ['Choose the Endeavour Group updates that are useful to you. Review your email preferences using the link below.', 'You can manage your Endeavour Group communication choices whenever your needs change. Here is how.'],
  reengage: ['It has been a while. Catch up on the latest Endeavour Group news on our official website.', 'Thanks for your interest. Here is a next-step guide to our news and to choosing the emails you receive.'],
  cart: ['You started an application on the Endeavour Group careers page. Return to the official page to finish it.', 'Need a hand with your application? Here is the official careers and contact information.'],
  winback: ['It has been a while since you last heard from us. See what is new at Endeavour Group.', 'Take your time with our latest reports and results, published on the official website.'],
};
const LIQUOR_LEGAL = 'You are receiving Endeavour Group communications according to your communication preferences. You can update your preferences or unsubscribe at any time. Endeavour Group supports the responsible service of alcohol. It is against the law to sell or supply alcohol to, or to obtain alcohol on behalf of, a person under the age of 18 years.';

/** Campaign-scoped drafts: distinct initial/follow-up copy, with no borrowed prices or benefit claims. */
export function journeyEmailTemplates(business: 'dental' | 'general' | 'liquor', account?: { name: string; host?: string; industry?: string; summary?: string }): AmilTemplate[] {
  // General accounts: copy in the account's own name and industry, pointing to its own official website.
  const n = business === 'general' ? account?.name?.trim() : undefined;
  const site = account?.host || 'our official website';
  const ind = industryProfile(account?.industry);
  // The first sentence of the website's own description, used as the opening line of initial emails.
  const about = (account?.summary || '').replace(/\s+/g, ' ').trim().match(/^.{20,220}?[.!?](\s|$)/)?.[0]?.trim() || '';
  const general = n ? {
    preheader: (follow: boolean) => follow ? `A short ${n} guide to help you choose your next step.` : about || `Explore ${ind.offering} from ${n}.`,
    heroSub: (follow: boolean) => follow ? `A short guide to ${ind.offering} from ${n}.` : `Explore ${ind.offering} from ${n} on ${site}.`,
    intro: (follow: boolean) => follow ? `Here is a short guide to ${ind.offering} from ${n}. Explore it at your own pace on ${site}.` : `${about ? `${about} ` : ''}Explore ${ind.offering} from ${n} and ${ind.action} on ${site}.`,
    legal: `You are receiving ${n} messages according to your communication preferences. You can update your preferences or unsubscribe at any time.${ind.legal ? ` ${ind.legal}` : ''}`,
  } : null;
  return STRATEGY_KEYS.flatMap((key) => {
    const journey = journeyFor(key, business, n, account?.industry);
    return journey.campaigns.flatMap((campaign) => ['story', 'guide'].map((layout): AmilTemplate => {
      const follow = campaign.role === 'follow_up';
      const guide = layout === 'guide';
      const dental = business === 'dental';
      const liquor = business === 'liquor';
      const email: EmailContent = {
        subject: `${guide ? 'Your guide: ' : ''}${campaign.subject}`,
        preheader: dental ? DENTAL_COPY[key][follow ? 1 : 0] : liquor ? LIQUOR_COPY[key][follow ? 1 : 0] : general ? general.preheader(follow) : campaign.purpose,
        eyebrow: dental ? 'AMIL DENTAL' : liquor ? 'ENDEAVOUR GROUP' : n ? n.toUpperCase().slice(0, 40) : 'YOUR NEXT STEP', headline: campaign.name,
        heroSub: dental ? (follow ? 'Helpful information for your next step.' : 'Explore the official Amil Dental information.') : liquor ? (follow ? 'A helpful guide for your next step.' : 'Read more on endeavourgroup.com.au.') : general ? general.heroSub(follow) : campaign.purpose,
        heroImage: dental && !guide ? (key === 'welcome' || key === 'retention' ? AMIL_IMAGES.smile.url : AMIL_IMAGES.care.url) : '',
        trustBar: false, greeting: true,
        intro: dental ? DENTAL_COPY[key][follow ? 1 : 0] : liquor ? LIQUOR_COPY[key][follow ? 1 : 0] : general ? general.intro(follow) : n ? (follow ? `Here is a helpful guide to the ${n} information we shared. Explore it at your own pace on ${site}.` : `Explore what ${n} offers and choose your next step on ${site}.`) : follow ? 'Here is a helpful guide to the information we shared. Explore the official information at your own pace.' : 'Explore the information that is relevant to you and choose your next step using our official website.',
        bulletsTitle: guide ? 'A simple guide' : '',
        bullets: guide ? dental
          ? key === 'hygiene' || key === 'retention' ? ['Review the communications you want to receive', 'Choose useful information and support resources', 'Update your communication preferences']
            : key === 'welcome' ? ['Read the official getting-started information', 'Explore the guidance for using your plan', 'Find the official support resources']
              : ['Explore the official dental-plan information', 'Review the information relevant to your needs', 'Use the official website for your next step']
          : liquor ? key === 'hygiene' || key === 'retention' ? ['Choose the updates you want to receive', 'Read our responsibility and sustainability commitments', 'Update your communication preferences']
            : key === 'welcome' ? ['Read about Endeavour Group and our purpose', 'Explore our retail and hotel brands', 'Follow the latest news on endeavourgroup.com.au']
              : ['Read the latest Endeavour Group news', 'Explore our brands on the official website', 'Choose the updates you want to receive']
          : n ? (key === 'hygiene' ? [`Choose the ${n} updates you want to receive`, 'Check your contact details are up to date', 'Update your communication preferences'] : [...ind.guide]) : ['Review the official information', 'Choose the option that is relevant to you', 'Use the official website for your next step'] : [],
        highlightType: 'none', highlightLabel: '', highlightValue: '', highlightNote: '',
        ctaText: campaign.cta, ctaLink: campaign.link,
        cta2Text: '', cta2Link: '', secondaryText: '', appBanner: false, statsBand: false,
        legal: liquor ? LIQUOR_LEGAL : dental ? 'You are receiving Amil Dental communications according to your communication preferences. You can update your preferences or unsubscribe at any time.' : general ? general.legal : `You are receiving ${n ? `${n} ` : ''}messages according to your communication preferences. You can update your preferences or unsubscribe at any time.`,
        theme: dental ? (guide ? 'cyan' : 'purple') : liquor ? (guide ? 'gold' : 'green') : 'navy',
      };
      return {
        id: `JB-${business.toUpperCase()}-${key.toUpperCase()}-${campaign.role.toUpperCase()}-${layout.toUpperCase()}`,
        name: `${campaign.name} · ${guide ? 'Practical guide' : 'Brand story'}`,
        channel: 'Email', topic: TOPICS[key], journeyCampaignId: campaign.id,
        source: dental ? 'Amil Dental business draft · customer-inspired layout; review official links and current copy' : liquor ? 'Endeavour Group business draft · corporate update for opted-in, age-verified subscribers; links to endeavourgroup.com.au; review before use' : n ? `${n} journey draft (${ind.label.toLowerCase()}) · built from the account name and ${site}; review links and copy before use` : 'Account-branded journey draft',
        bestFor: `${follow ? 'Follow-up email' : 'Initial email'} · ${guide ? 'Checklist and next steps' : 'One clear call to action'}`,
        openLift: 0, clickLift: 0, convLift: 0, email,
      };
    }));
  });
}

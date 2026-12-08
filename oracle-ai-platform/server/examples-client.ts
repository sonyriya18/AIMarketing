// Sample data in the client's own business terms. The synthetic examples keep every number (so the
// analyses and their checks stay the same) but use the client's campaigns, audiences, website
// pages and currency, like Responsys's business packs. Still labelled synthetic everywhere.
import type { Brand } from "../shared/clients";

type Rec = Record<string, any>;
interface Pack {
  names: Record<string, string>;
  subjects?: Record<string, string>;
  html: [string, string][];
  pages: Record<string, string>;
  tracking: Record<string, string>;
  /** Website event names in the client's own terms (the counts stay the same). */
  events: Record<string, string>;
  country: (c: string) => string;
  phone: [string, string][];
}

const ENDEAVOUR: Pack = {
  names: {
    "C-101": "Endeavour partner briefing invitation (synthetic)",
    "C-102": "Endeavour Group news update (synthetic)",
    "C-103": "New subscriber welcome nurture (synthetic)",
    "C-104": "Endeavour Group monthly newsletter (synthetic)",
    "C-105": "Sustainability report launch (synthetic)",
    "C-106": "Win back lapsed newsletter subscribers (synthetic)",
    "E-201": "Partner briefing invite email (synthetic)",
    "E-202": "News update email (synthetic)",
    "F-301": "Partner briefing registration form (synthetic)",
    "EV-1": "Endeavour partner briefing (synthetic)",
    "EV-2": "Supplier roadshow Sydney (synthetic)",
    "EV-3": "Year-end partner planning briefing (synthetic)",
    "D-1": "Endeavour Group email (synthetic)",
    "D-2": "Endeavour Group SMS (synthetic)",
    "SEG-A": "Endeavour Group newsletter subscribers (synthetic)",
    "SEG-B": "Lapsed newsletter subscribers (synthetic)",
    "SEG-C": "Supplier and partner contacts, partial export (synthetic)",
    "SEG-D": "SMS event reminder audience (synthetic)",
    "R-1": "endeavourgroup.com.au daily sessions by device (synthetic)",
  },
  subjects: { "E-201": "Join our partner briefing" },
  html: [
    ["Join our live product webinar", "Join our partner briefing"],
    [
      "In 45 minutes our team shows how to plan, launch and measure a campaign end to end, with time for your questions.",
      "In 45 minutes our team shares updates from across our stores and hotels, with time for your questions.",
    ],
    [
      "http://example.test/register",
      "https://www.endeavourgroup.com.au/contact",
    ],
    ["What is new this month", "What is new at Endeavour Group this month"],
    [
      "Three improvements that save your team time: faster reports, simpler sharing and a new mobile view.",
      "Read the latest news from our stores, hotels and people, and our sustainability progress, on the official website.",
    ],
    ["https://example.test/news", "https://www.endeavourgroup.com.au/news-and-media"],
    ["#c74634", "#14364a"],
  ],
  pages: {
    "/webinar": "/news-and-media",
    "/blog/q4-trends": "/sustainability",
    "/product": "/our-brands",
    "/pricing": "/investor-relations",
    "/": "/",
    "/home": "/",
    "/products/trail-tent-2p": "/careers/jobs/retail-team-member-sample",
    "/products/trail-tent-4p": "/careers/jobs/hotel-team-member-sample",
    "/products/alpine-boot": "/careers/jobs/distribution-centre-sample",
    "/category/tents": "/careers/retail",
    "/category/boots": "/careers/hotels",
    "/blog/packing-list": "/news-and-media/sample-article",
    "/sale": "/careers",
    "/size-guide": "/contact",
  },
  tracking: {
    view_product: "Job listing viewed (careers)",
    add_to_cart: "Application started",
    checkout_start: "Application details completed",
    purchase: "Application submitted",
  },
  events: {
    view_product: "view_job_listing",
    add_to_cart: "start_application",
    checkout_start: "complete_application_details",
    purchase: "submit_application",
    view_article: "view_news_article",
    promo_banner_click: "careers_banner_click",
  },
  country: (c) => (c === "NZ" ? "NZ" : "AU"),
  phone: [["+155", "+614"]],
};

const AMIL: Pack = {
  names: {
    "C-101": "Dental care Q&A webinar invitation (synthetic)",
    "C-102": "Member benefits update (synthetic)",
    "C-103": "New member welcome nurture (synthetic)",
    "C-104": "Monthly smile newsletter (synthetic)",
    "C-105": "Family dental plan launch (synthetic)",
    "C-106": "Win back lapsed prospects (synthetic)",
    "E-201": "Dental care Q&A invite email (synthetic)",
    "E-202": "Member benefits email (synthetic)",
    "F-301": "Q&A registration form (synthetic)",
    "EV-1": "Dental care Q&A webinar (synthetic)",
    "EV-2": "Company plans roadshow São Paulo (synthetic)",
    "EV-3": "Year-end benefits webinar (synthetic)",
    "D-1": "Amil Dental email (synthetic)",
    "D-2": "Amil Dental SMS (synthetic)",
    "SEG-A": "Members with marketing consent (synthetic)",
    "SEG-B": "Prospects who started but did not contract (synthetic)",
    "SEG-C": "Company plan prospects, partial export (synthetic)",
    "SEG-D": "SMS plan reminder audience (synthetic)",
    "R-1": "Amil Dental daily sessions by device (synthetic)",
  },
  subjects: { "E-201": "Join our dental care Q&A" },
  html: [
    ["Join our live product webinar", "Join our live dental care Q&A"],
    [
      "In 45 minutes our team shows how to plan, launch and measure a campaign end to end, with time for your questions.",
      "In 45 minutes our team explains how to make the most of your dental plan, with time for your questions.",
    ],
    [
      "http://example.test/register",
      "http://www.amildental.com.br/faleconosco",
    ],
    ["What is new this month", "Your member benefits"],
    [
      "Three improvements that save your team time: faster reports, simpler sharing and a new mobile view.",
      "Book a first appointment in the app (selected cities in RJ and SP) and use your pharmacy discount.",
    ],
    [
      "https://example.test/news",
      "https://www.amildental.com.br/beneficios-dental",
    ],
    ["#c74634", "#461bff"],
  ],
  pages: {
    "/webinar": "/faleconosco",
    "/blog/q4-trends": "/beneficios-dental",
    "/product": "/individual-e-familiar/indfamcorretorb2c",
    "/pricing": "/formasdepagamento",
    "/home": "/",
    "/products/trail-tent-2p":
      "/plano-odontologico/dental-bronze-doc-pf/970682_DENTALAPI",
    "/products/trail-tent-4p":
      "/plano-odontologico/dental-prata-clareia-pf/970685_DENTALAPI",
    "/products/alpine-boot":
      "/plano-odontologico/dental-ouro-orto-pf/970688_DENTALAPI",
    "/category/tents": "/individual-e-familiar/indfamcorretorb2c",
    "/category/boots": "/pequenas-e-m%C3%A9dias-empresas/pmecorretorB2C",
    "/blog/packing-list": "/beneficios-dental",
    "/sale": "/formasdepagamento",
    "/stores": "/faleconosco",
    "/size-guide": "/clientepfpme",
  },
  tracking: {
    view_product: "Dental plan page viewed",
    add_to_cart: "Plan chosen for online contracting",
    checkout_start: "Online contracting started",
    purchase: "Plan contracted (payment confirmed)",
  },
  events: {
    view_product: "view_dental_plan",
    add_to_cart: "choose_plan",
    checkout_start: "start_online_contracting",
    purchase: "contract_plan",
    view_article: "view_dental_health_article",
    promo_banner_click: "plan_banner_click",
  },
  country: () => "BR",
  phone: [
    ["+614", "+55119"],
    ["+155", "+55219"],
  ],
};

const PACKS: Record<string, Pack> = {
  "endeavour-group": ENDEAVOUR,
  "amil-dental": AMIL,
};

/** The synthetic example for an app, in the client's terms (unchanged for other clients). */
/** A sample website event in the client's own terms (unchanged when there is no client pack). */
export function clientEvent(brand: Brand, name: string) {
  return PACKS[brand.template || ""]?.events[name] || name;
}

export function clientExample(
  records: Rec[],
  brand: Brand,
  currency: string,
): Rec[] {
  const p = PACKS[brand.template || ""];
  if (!p) return records;
  const page = (v: unknown) =>
    typeof v === "string" && p.pages[v] ? p.pages[v] : v;
  return records.map((r0) => {
    const r: Rec = { ...r0 };
    if (r.id && p.names[r.id] && typeof r.name === "string")
      r.name = p.names[r.id];
    if (r.type === "asset" && p.subjects?.[r.id] && r.subject)
      r.subject = p.subjects[r.id];
    if (typeof r.html === "string")
      for (const [a, b] of p.html) r.html = r.html.split(a).join(b);
    if ("page" in r) r.page = page(r.page);
    if ("firstPageUrl" in r) r.firstPageUrl = page(r.firstPageUrl);
    if (r.type === "tracking_spec" && p.tracking[r.id])
      r.description = p.tracking[r.id];
    if (r.type === "tracking_spec" && p.events[r.id]) r.id = p.events[r.id];
    if (r.type === "event" && p.events[r.event]) r.event = p.events[r.event];
    if (typeof r.conversionDefinition === "string")
      r.conversionDefinition = r.conversionDefinition.replace(
        /\bpurchase\b/,
        p.events.purchase,
      );
    if (r.type === "profile") {
      if (r.country) r.country = p.country(r.country);
      if (typeof r.phone === "string")
        for (const [a, b] of p.phone)
          if (r.phone.startsWith(a)) {
            r.phone = b + r.phone.slice(a.length);
            break;
          }
    }
    // Money in the source's reporting currency; the one deliberately foreign row stays foreign.
    if (r.type === "opportunity" && r.currency === "USD") r.currency = currency;
    return r;
  });
}

/**
 * The loaded sample sits in a dataset named "Sample data (synthetic)", so each name no longer
 * repeats "(synthetic)". Only display names change; ids, numbers and links stay as they are.
 */
export function plainSampleNames(records: Rec[]): Rec[] {
  const plain = (v: unknown) =>
    typeof v === "string" ? v.replace(/\s*\(synthetic\)/gi, "").trim() : v;
  return records.map((r) => {
    const out: Rec = { ...r };
    for (const k of ["name", "title", "subject", "description", "label"])
      if (typeof out[k] === "string") out[k] = plain(out[k]);
    return out;
  });
}

// Sample data in the client's own business terms. The synthetic examples keep every number (so the
// analyses and their checks stay the same) but use the client's campaigns, audiences, website
// pages and currency, like Responsys's business packs. Still labelled synthetic everywhere.
import type { Brand } from "../shared/clients";
import { industryProfile, named } from "../shared/industry";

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

// Country and mobile prefix for an "Other account", from its timezone.
const PLACES: [RegExp, string, string][] = [
  [/^Australia\//, "AU", "+614"],
  [/^Pacific\/Auckland/, "NZ", "+6421"],
  [/^America\/Sao_Paulo/, "BR", "+55119"],
  [/^Europe\/London/, "GB", "+447"],
  [/^Asia\/(Kolkata|Calcutta)/, "IN", "+919"],
  [/^Asia\/Singapore/, "SG", "+658"],
  [/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix)/, "US", "+1555"],
];

// Sample page paths, in the order they take the website's own pages, and the neutral paths used
// when the website has fewer pages.
const PAGE_SLOTS: [string, string][] = [
  ["/products/trail-tent-2p", "/products/featured-1"],
  ["/products/trail-tent-4p", "/products/featured-2"],
  ["/products/alpine-boot", "/products/featured-3"],
  ["/category/tents", "/products"],
  ["/category/boots", "/services"],
  ["/sale", "/offers"],
  ["/stores", "/contact"],
  ["/size-guide", "/help"],
  ["/blog/packing-list", "/news/latest"],
  ["/product", "/products/overview"],
  ["/pricing", "/pricing"],
  ["/webinar", "/events"],
  ["/blog/q4-trends", "/news"],
];

/**
 * The sample pack for an account added as "Other account": its own name, website pages, colour,
 * description and country, read from what was entered and from its official website.
 */
export function accountPack(brand: Brand, productPaths: string[] = []): Pack {
  const n = brand.displayName || "Your business";
  const site = brand.website || brand.responsysWebsite || "";
  let host = "";
  try {
    host = site ? new URL(site).hostname.replace(/^www\./, "") : "";
  } catch {
    /* keep it empty */
  }
  const own = (brand.links || [])
    .slice(1)
    .map((l) => {
      try {
        const u = new URL(l.url);
        return { label: l.label, path: u.pathname.replace(/\/$/, "") || "/" };
      } catch {
        return null;
      }
    })
    .filter((x): x is { label: string; path: string } => !!x && x.path !== "/");
  const used = new Set<string>();
  const pages: Record<string, string> = { "/home": "/", "/": "/" };
  // With a connected shop feed, the sample product pages are real product pages from it.
  const shopPaths = productPaths.slice(0, 3);
  PAGE_SLOTS.forEach(([sample, neutral], i) => {
    if (shopPaths[i] && !used.has(shopPaths[i]!)) {
      used.add(shopPaths[i]!);
      pages[sample] = shopPaths[i]!;
      return;
    }
    const mine = own[i - shopPaths.length]?.path;
    const path = mine && !used.has(mine) ? mine : neutral;
    used.add(path);
    pages[sample] = path;
  });
  const offer = own[0]?.label || "new product";
  const contact =
    (brand.links || []).find((l) => /contact|help|support/i.test(l.label))?.url ||
    site ||
    "https://www.example.com/contact";
  const news =
    (brand.links || []).find((l) => /news|media|blog|offer|deal/i.test(l.label))?.url ||
    site ||
    "https://www.example.com/";
  const about =
    brand.summary?.replace(/\s+/g, " ").trim().slice(0, 220) ||
    `See what is new at ${n} on the official website.`;
  // Website text goes into sample email HTML: escape it.
  const esc = (v: string) =>
    v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const city = (brand.timezone || "").split("/").pop()?.replace(/_/g, " ") || "";
  const place = PLACES.find(([re]) => re.test(brand.timezone || ""));
  // Campaign, event, audience and funnel names for the industry the official website describes.
  const ind = industryProfile(brand.industry);
  const x = (v: string) => named(v, n);
  const roadshow = (v: string) =>
    /roadshow$/i.test(v) && city && !/^UTC$/i.test(city) ? `${v} ${city}` : v;
  return {
    names: {
      "C-101": x(ind.samples.campaigns[0]),
      "C-102": x(ind.samples.campaigns[1]),
      "C-103": x(ind.samples.campaigns[2]),
      "C-104": x(ind.samples.campaigns[3]),
      "C-105": ind.key === "general" ? `${offer} campaign launch` : x(ind.samples.campaigns[4]),
      "C-106": x(ind.samples.campaigns[5]),
      "E-201": `${n} webinar invite email`,
      "E-202": `${n} update email`,
      "F-301": "Webinar registration form",
      "EV-1": x(ind.samples.events[0]),
      "EV-2": roadshow(x(ind.samples.events[1])),
      "EV-3": x(ind.samples.events[2]),
      "D-1": `${n} email`,
      "D-2": `${n} SMS`,
      "SEG-A": x(ind.samples.audiences[0]),
      "SEG-B": x(ind.samples.audiences[1]),
      "SEG-C": x(ind.samples.audiences[2]),
      "SEG-D": x(ind.samples.audiences[3]),
      "R-1": `${host || n} daily sessions by device`,
    },
    subjects: { "E-201": `Join the ${x(ind.samples.events[0])}` },
    html: [
      ["Join our live product webinar", esc(`Join the ${x(ind.samples.events[0])}`)],
      [
        "In 45 minutes our team shows how to plan, launch and measure a campaign end to end, with time for your questions.",
        esc(
          ind.key === "general"
            ? `In 45 minutes the ${n} team shares what is new and how to get the most from it, with time for your questions.`
            : `In 45 minutes the ${n} team explains ${ind.offering} and how to ${ind.action}, with time for your questions.`,
        ),
      ],
      ["http://example.test/register", esc(contact)],
      ["What is new this month", esc(`What is new at ${n} this month`)],
      [
        "Three improvements that save your team time: faster reports, simpler sharing and a new mobile view.",
        esc(about),
      ],
      ["https://example.test/news", esc(news)],
      ...(brand.color ? ([["#c74634", brand.color]] as [string, string][]) : []),
    ],
    pages,
    tracking: {
      view_product: ind.samples.funnel[0],
      add_to_cart: ind.samples.funnel[1],
      checkout_start: ind.samples.funnel[2],
      purchase: ind.samples.funnel[3],
    },
    events: {},
    country: (c) => place?.[1] || c,
    phone: place ? [["+155", place[2]], ["+614", place[2]]] : [],
  };
}

/** The client's pack: a template pack, or one made from an "Other account"'s own details. */
function packFor(brand: Brand, productPaths: string[] = []): Pack | undefined {
  if (brand.template) return PACKS[brand.template];
  return brand.displayName ? accountPack(brand, productPaths) : undefined;
}

/** A sample website event in the client's own terms (unchanged when there is no client pack). */
export function clientEvent(brand: Brand, name: string) {
  return packFor(brand)?.events[name] || name;
}

export function clientExample(
  records: Rec[],
  brand: Brand,
  currency: string,
  productPaths: string[] = [],
): Rec[] {
  const p = packFor(brand, productPaths);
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
    if (typeof r.conversionDefinition === "string" && p.events.purchase)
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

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

/**
 * The client's logo for the sample emails. A platform logo stays a short "/brand/…" path (the
 * preview shows it from this platform without loading remote images); a small embedded logo is
 * kept; anything else gives a text header with the name, so the email never shows a broken image.
 * Imported text fields are limited to 20,000 characters, so a large embedded logo is not used.
 */
function logoImage(brand: Brand): string | null {
  const src = brand.logos?.onDark || brand.logos?.primary || "";
  if (/^\/brand\/[a-z0-9-]+\.(svg|png)$/i.test(src)) return src;
  if (/^data:image\//i.test(src) && src.length < 6000) return src;
  return null;
}
const escAttr = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * Sample emails dressed as the client's own: the placeholder banner becomes a header in the client's
 * colour with its logo, headings and buttons use the client colour, and the footer links to the
 * official website. The words and numbers stay as in the sample (still labelled synthetic).
 */
export function brandSampleEmail(html: string, brand: Brand, logo: string | null): string {
  const color = /^#[0-9a-f]{6}$/i.test(brand.color || "") ? brand.color! : "#1d1d1f";
  const name = escAttr(brand.displayName || "Your brand");
  const site = brand.website && /^https:\/\//i.test(brand.website) ? brand.website : "";
  const header = `<div style="background:${color};padding:22px 16px;text-align:center;border-radius:6px 6px 0 0">${
    logo ? `<img src="${escAttr(logo)}" alt="${name}" style="height:40px;width:auto;max-width:220px">` : `<span style="color:#fff;font-size:20px;font-weight:bold">${name}</span>`
  }</div>`;
  let out = html.replace(/<img\b[^>]*src="https:\/\/cdn\.example\.test\/[^"]*"[^>]*>/i, header);
  if (out === html) out = out.replace(/(<div style="max-width:600px[^>]*>)/i, `$1${header}`);
  out = out
    .replace(/(<h1 style="[^"]*color:)#1d1d1f/gi, `$1${color}`)
    .replace(/background:#c74634/gi, `background:${color}`)
    .replace(/<h1 style="/i, '<h1 style="margin-top:20px;')
    .replace(/https?:\/\/example\.test\/unsubscribe/gi, "#unsubscribe");
  if (site)
    out = out.replace(
      /(Synthetic example\.)/i,
      `${name} · <a href="${escAttr(site)}" style="color:#888">${escAttr(new URL(site).hostname.replace(/^www\./, ""))}</a> · $1`,
    );
  return out;
}

// Sample places by country: [state code, city].
const SAMPLE_PLACES: Record<string, [string, string][]> = {
  AU: [["NSW", "Sydney"], ["VIC", "Melbourne"], ["QLD", "Brisbane"], ["WA", "Perth"], ["SA", "Adelaide"], ["NSW", "Newcastle"]],
  NZ: [["AUK", "Auckland"], ["WGN", "Wellington"], ["CAN", "Christchurch"]],
  BR: [["SP", "São Paulo"], ["RJ", "Rio de Janeiro"], ["SP", "Campinas"], ["MG", "Belo Horizonte"], ["RJ", "Niterói"]],
  US: [["NY", "New York"], ["CA", "Los Angeles"], ["TX", "Austin"], ["IL", "Chicago"]],
  GB: [["ENG", "London"], ["ENG", "Manchester"], ["SCT", "Edinburgh"]],
  IN: [["MH", "Mumbai"], ["KA", "Bengaluru"], ["DL", "Delhi"]],
  CA: [["ON", "Toronto"], ["BC", "Vancouver"]],
  SG: [["SG", "Singapore"]],
};

/**
 * Sample profile details an audience can be built on: place, consent (copied from the consent
 * records), customer status, purchase and website-visit dates. All synthetic and deterministic:
 * the same person gets the same details on every load.
 */
function profileDetails(records: Rec[], brand: Brand): Rec[] {
  const consent = new Map<string, Record<string, string>>();
  for (const r of records)
    if (r.type === "consent" && r.masterId && r.purpose === "marketing") {
      const c = consent.get(r.masterId) || {};
      c[r.channel] = r.status === "granted" ? "granted" : "denied";
      consent.set(r.masterId, c);
    }
  const dates = records
    .filter((r) => r.type === "profile" && typeof r.updatedAt === "string")
    .map((r) => Date.parse(r.updatedAt))
    .filter((n) => !Number.isNaN(n));
  if (!dates.length) return records;
  const ref = Math.max(...dates);
  const day = (n: number) => new Date(ref - n * 86_400_000).toISOString().slice(0, 10);
  const members = brand.template === "amil-dental" || brand.industry === "health" || brand.industry === "insurance";
  const words = members
    ? { now: "member", new: "prospect", old: "former member" }
    : { now: "customer", new: "prospect", old: "lapsed customer" };
  const pageTypes =
    brand.template === "amil-dental"
      ? ["plan", "news", "page", "plan", "offer"]
      : brand.template === "endeavour-group" || brand.sector === "liquor_retail"
        ? ["news", "brand", "page", "brand", "news"]
        : ["product", "news", "page", "offer", "plan", "brand"];
  const alcohol = brand.template === "endeavour-group" || brand.sector === "liquor_retail";
  return records.map((r) => {
    if (r.type !== "profile") return r;
    const key = String(r.masterId || r.id);
    const n = Number(key.replace(/\D/g, "")) || 0;
    const out: Rec = { ...r };
    const places = SAMPLE_PLACES[r.country as string];
    if (places) {
      const [state, city] = places[n % places.length]!;
      out.state = state;
      out.city = city;
    }
    const c = r.masterId ? consent.get(r.masterId) : undefined;
    if (c?.email) out.emailConsent = c.email;
    if (c?.sms) out.smsConsent = c.sms;
    const k = n % 10;
    out.customerStatus = k < 4 ? words.now : k < 8 ? words.new : words.old;
    if (k < 4) {
      out.customerSince = day(n % 3 === 0 ? n % 28 : 30 + ((n * 7) % 700));
      out.lastPurchaseAt = day((n * 3) % 120);
    } else if (k >= 8) {
      out.customerSince = day(500 + ((n * 7) % 400));
      out.lastPurchaseAt = day(380 + ((n * 11) % 200));
    }
    if (n % 5 !== 4) {
      out.lastVisitAt = day((n * 5) % 60);
      out.lastPageType = pageTypes[(n * 7) % pageTypes.length];
    }
    if (n % 3 === 0) out.lastOfferClickAt = day((n * 2) % 150);
    if (alcohol) out.ageVerified = n % 7 === 6 ? "no" : "yes";
    return out;
  });
}

export function clientExample(
  records: Rec[],
  brand: Brand,
  currency: string,
  productPaths: string[] = [],
): Rec[] {
  const p = packFor(brand, productPaths);
  if (!p) return records;
  const logo = logoImage(brand);
  const page = (v: unknown) =>
    typeof v === "string" && p.pages[v] ? p.pages[v] : v;
  const mapped = records.map((r0) => {
    const r: Rec = { ...r0 };
    if (r.id && p.names[r.id] && typeof r.name === "string")
      r.name = p.names[r.id];
    if (r.type === "asset" && p.subjects?.[r.id] && r.subject)
      r.subject = p.subjects[r.id];
    if (typeof r.html === "string") {
      for (const [a, b] of p.html) r.html = r.html.split(a).join(b);
      r.html = brandSampleEmail(r.html, brand, logo);
    }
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
  return profileDetails(mapped, brand);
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

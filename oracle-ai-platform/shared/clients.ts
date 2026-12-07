// Client branding: each client company has its own name, logos, official websites, sector rules,
// links and context facts. Templates are starting points an administrator applies and can edit.
// Facts were read from the official websites on 2026-11-19 and are context, never campaign results.
import type { ProductId } from "./catalog";

export interface BrandLink {
  label: string;
  url: string;
}
export interface BrandFact {
  id: string;
  text: string;
  source: string;
}
export interface Brand {
  template?: string;
  displayName?: string;
  summary?: string;
  sector?: "liquor_retail" | "dental_health" | "general";
  color?: string;
  /** Second brand colour (buttons, highlights) for client-branded emails and screens. */
  accent?: string;
  logos?: { primary?: string; secondary?: string; onDark?: string };
  website?: string;
  links?: BrandLink[];
  /** The client's own Oracle application addresses (tenant login pages). Empty until configured. */
  appLinks?: Partial<Record<ProductId, string>>;
  facts?: BrandFact[];
  guardrails?: string[];
  researchedOn?: string;
  timezone?: string;
  currency?: string;
  /** Name of the client's business account inside Responsys (created once if missing). */
  responsysAccount?: string;
  /** Official website stored on that Responsys account (its business context). */
  responsysWebsite?: string;
}

/** Logos bundled with the platform (served from /brand). Other logos must be HTTPS or data images. */
export const BUNDLED_LOGOS = [
  "/brand/endeavour-group.svg",
  "/brand/endeavour-group-white.svg",
  "/brand/danmurphys-logo.svg",
  "/brand/amil-dental.png",
  "/brand/amil-dental-white.png",
] as const;

export const CLIENT_TEMPLATES: {
  key: string;
  name: string;
  slug: string;
  brand: Brand;
}[] = [
  {
    key: "endeavour-group",
    name: "Endeavour Group",
    slug: "endeavour-group",
    brand: {
      template: "endeavour-group",
      displayName: "Endeavour Group",
      summary:
        "Endeavour Group is Australia's largest retail drinks network and portfolio of licensed hotels.",
      sector: "liquor_retail",
      color: "#14364a",
      logos: {
        primary: "/brand/endeavour-group.svg",
        onDark: "/brand/endeavour-group-white.svg",
      },
      website: "https://www.endeavourgroup.com.au/",
      links: [
        {
          label: "Endeavour Group website",
          url: "https://www.endeavourgroup.com.au/",
        },
      ],
      appLinks: {},
      // The business account Responsys already knows for this client (its own preset), so
      // Responsys keeps its configured business context.
      responsysAccount: "Endeavour Group - DM",
      responsysWebsite: "https://www.danmurphys.com.au/dm/home",
      facts: [
        {
          id: "W1",
          text: "Endeavour Group describes itself as Australia's largest retail drinks network and portfolio of licensed hotels.",
          source: "https://www.endeavourgroup.com.au/",
        },
        {
          id: "W2",
          text: "Brands listed on the Endeavour Group website include Dan Murphy's, BWS, ALH, Langtons, Pinnacle Drinks, MixIn and endeavourX.",
          source: "https://www.endeavourgroup.com.au/",
        },
        {
          id: "W3",
          text: 'Stated purpose: "to create a more sociable future, together", with a team of about 30,000.',
          source: "https://www.endeavourgroup.com.au/",
        },
        {
          id: "W4",
          text: "Homepage news: Dan Murphy's was awarded Canstar Blue's 2026 Most Satisfied Customers award for Best Liquor Retailer.",
          source: "https://www.endeavourgroup.com.au/",
        },
        {
          id: "W5",
          text: "Homepage news: Endeavour Group and Quantium launched an AI insights engine for the drinks industry.",
          source: "https://www.endeavourgroup.com.au/",
        },
      ],
      guardrails: [
        "Alcohol marketing: target only audiences verified as 18+ and follow the ABAC Responsible Alcohol Marketing Code.",
        "Do not link alcohol to social, sexual or sporting success, and do not encourage excessive drinking.",
      ],
      researchedOn: "2026-11-19",
      timezone: "Australia/Sydney",
      currency: "AUD",
    },
  },
  {
    key: "amil-dental",
    name: "Amil",
    slug: "amil",
    brand: {
      template: "amil-dental",
      displayName: "Amil Dental",
      summary:
        "Amil Dental offers dental plans in Brazil for individuals, families and companies, with online contracting on its official website.",
      sector: "dental_health",
      color: "#461bff",
      accent: "#00adff",
      logos: {
        primary: "/brand/amil-dental.png",
        onDark: "/brand/amil-dental-white.png",
      },
      website: "https://www.amildental.com.br/",
      links: [
        { label: "Amil Dental website", url: "https://www.amildental.com.br/" },
      ],
      appLinks: {},
      // The business account Responsys already knows for this client (its own preset).
      responsysAccount: "Amil",
      responsysWebsite: "https://www.amildental.com.br/",
      facts: [
        {
          id: "W1",
          text: "Amil Dental sells dental plans for individuals, families and companies, with contracting fully online on its official website.",
          source: "https://www.amildental.com.br/",
        },
        {
          id: "W2",
          text: "The website lists a 24-hour customer service centre and a 24-hour dental emergency service.",
          source: "https://www.amildental.com.br/",
        },
        {
          id: "W3",
          text: "The website lists accredited dentists across Brazil, and X-rays including panoramic X-rays in all plans.",
          source: "https://www.amildental.com.br/",
        },
        {
          id: "W4",
          text: "The website says the plan can be used 24 hours after payment is confirmed (credit card or annual bank slip).",
          source: "https://www.amildental.com.br/",
        },
        {
          id: "W5",
          text: "Member benefits listed on the website: booking a first appointment in the app (selected cities in RJ and SP), exclusive conditions on Invisalign aligners, and a pharmacy discount.",
          source: "https://www.amildental.com.br/",
        },
      ],
      guardrails: [
        "Prices, plans and offers may only be copied from the official Amil Dental website, with their eligibility and waiting-period (carência) terms.",
        "Contact only people with marketing consent (LGPD), and never promise treatment results or health outcomes.",
      ],
      researchedOn: "2026-12-07",
      timezone: "America/Sao_Paulo",
      currency: "BRL",
    },
  },
];

/** Official Oracle documentation per product (each address verified to answer on 2026-11-19). */
export const PRODUCT_DOCS: Record<ProductId, BrandLink[]> = {
  responsys: [
    {
      label: "Responsys user guide",
      url: "https://docs.oracle.com/en/cloud/saas/marketing/responsys-user/",
    },
    {
      label: "Responsys developer guide (REST API)",
      url: "https://docs.oracle.com/en/cloud/saas/marketing/responsys-develop/",
    },
  ],
  eloqua: [
    {
      label: "Eloqua user guide",
      url: "https://docs.oracle.com/en/cloud/saas/marketing/eloqua-user/",
    },
    {
      label: "Eloqua developer guide (REST and Bulk API)",
      url: "https://docs.oracle.com/en/cloud/saas/marketing/eloqua-develop/",
    },
  ],
  unity: [
    {
      label: "Unity user guide",
      url: "https://docs.oracle.com/en/cloud/saas/cx-unity/cx-unity-user/",
    },
    {
      label: "Unity developer guide",
      url: "https://docs.oracle.com/en/cloud/saas/cx-unity/cx-unity-develop/",
    },
  ],
  infinity: [
    {
      label: "Infinity user guide",
      url: "https://docs.oracle.com/en/cloud/saas/marketing/infinity-user/",
    },
    {
      label: "Infinity developer guide",
      url: "https://docs.oracle.com/en/cloud/saas/marketing/infinity-develop/",
    },
  ],
};

export const SECTOR_LABEL = {
  liquor_retail: "Liquor retail",
  dental_health: "Dental health plans",
  general: "General business",
} as const;

/** Ask AI starting questions in each client's own terms (shown before the general ones). */
export const CLIENT_QUESTIONS: Record<
  string,
  Partial<Record<ProductId, string[]>>
> = {
  "endeavour-group": {
    eloqua: [
      "Which Dan Murphy's campaigns need review this week, and why?",
      "Where did the My Dan's welcome nurture lose engagement?",
      "Which partner briefing events had low attendance, and what should we do next time?",
    ],
    unity: [
      "Why is the SMS weekend range audience not ready for Dan Murphy's SMS?",
      "How much do the My Dan's newsletter and lapsed member audiences overlap?",
      "Which consent gaps block Dan Murphy's email and SMS activation?",
    ],
    infinity: [
      "Where do Dan Murphy's shoppers drop off between the product page and the order?",
      "Which wine and spirits pages keep visitors longest, and which lose them on arrival?",
      "How do email visitors compare with search visitors on the way to checkout?",
    ],
  },
  "amil-dental": {
    eloqua: [
      "Which dental plan campaigns need review this week, and why?",
      "Where did the new member welcome nurture lose engagement?",
      "Which lead sources turn into contracted plans, and where do MQLs stall?",
    ],
    unity: [
      "Why is the SMS plan reminder audience not ready for Amil Dental SMS?",
      "Which consent (LGPD) gaps block email and SMS activation?",
      "How much do the member and lapsed prospect audiences overlap?",
    ],
    infinity: [
      "Where do visitors drop off between a plan page and online contracting?",
      "Which plan pages keep visitors longest, and which lose them on arrival?",
      "How does mobile compare with desktop on the way to contracting a plan?",
    ],
  },
};

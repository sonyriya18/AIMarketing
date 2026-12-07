// Email brand kits and link tables for client emails (Eloqua Email Builder, nurture programs).
// Like Responsys's link table, every button points to the specific page it talks about, never
// just the home page. Pages were checked to answer on the official websites on 2026-12-07.
// Colours, fonts and logos follow each brand's own website; they are used only inside emails.
import type { Brand } from "./clients";

export interface ClientLink {
  /** Link name, as in a Responsys link table (e.g. DM_WINE). */
  key: string;
  label: string;
  url: string;
}

export interface EmailTheme {
  id: string;
  label: string;
  /** Default sender name. */
  sender: string;
  /** Bundled logo shown in the header band. */
  logo?: string;
  /** Header band colour and its text colour. */
  band: string;
  bandInk: string;
  /** Heading colour, button colour and button text colour. */
  ink: string;
  button: string;
  buttonInk: string;
  /** Underline colour for text links (defaults to the button colour). */
  accent?: string;
  /** Page background behind the email and a soft panel colour for columns. */
  canvas: string;
  panel: string;
  font: "serif" | "sans";
  /** Buttons end with a chevron, like "Explore the store ›". */
  chevron: boolean;
  /** Square or rounded buttons. */
  radius: number;
  /** Link name used when a button has no page chosen yet. */
  homeKey: string;
  /** Small line under the header band (e.g. the brand's site navigation). */
  nav?: { label: string; key: string }[];
  /** Line added above the footer (responsible service, plan terms). */
  notice?: string;
}

const DM = "https://www.danmurphys.com.au";
const EG = "https://www.endeavourgroup.com.au";
const AM = "https://www.amildental.com.br";

export const CLIENT_LINKS: Record<string, ClientLink[]> = {
  "endeavour-group": [
    {
      key: "DM_HOME",
      label: "Dan Murphy's – store home",
      url: `${DM}/dm/home`,
    },
    { key: "DM_WINE", label: "Dan Murphy's – wine", url: `${DM}/list/wine` },
    { key: "DM_BEER", label: "Dan Murphy's – beer", url: `${DM}/list/beer` },
    {
      key: "DM_SPIRITS",
      label: "Dan Murphy's – spirits",
      url: `${DM}/list/spirits`,
    },
    {
      key: "DM_MY_DANS",
      label: "Dan Murphy's – My Dan's membership",
      url: `${DM}/my-dans`,
    },
    { key: "EG_HOME", label: "Endeavour Group – home", url: `${EG}/` },
    {
      key: "EG_ABOUT",
      label: "Endeavour Group – about us",
      url: `${EG}/about`,
    },
    {
      key: "EG_BRANDS",
      label: "Endeavour Group – our brands",
      url: `${EG}/our-brands`,
    },
    {
      key: "EG_DM",
      label: "Endeavour Group – Dan Murphy's brand page",
      url: `${EG}/brand/dan-murphys`,
    },
    {
      key: "EG_BWS",
      label: "Endeavour Group – BWS brand page",
      url: `${EG}/brand/bws`,
    },
    {
      key: "EG_NEWS",
      label: "Endeavour Group – news and media",
      url: `${EG}/news-and-media`,
    },
    {
      key: "EG_SUSTAINABILITY",
      label: "Endeavour Group – sustainability",
      url: `${EG}/sustainability`,
    },
    {
      key: "EG_RESPONSIBILITY",
      label: "Endeavour Group – responsibility and community",
      url: `${EG}/sustainability/responsibility-community`,
    },
    {
      key: "EG_CAREERS",
      label: "Endeavour Group – careers",
      url: `${EG}/careers`,
    },
    {
      key: "EG_INVESTORS",
      label: "Endeavour Group – investor relations",
      url: `${EG}/investor-relations`,
    },
    {
      key: "EG_REPORTS",
      label: "Endeavour Group – reports",
      url: `${EG}/investor-relations/reports`,
    },
    {
      key: "EG_CONTACT",
      label: "Endeavour Group – contact us",
      url: `${EG}/contact`,
    },
    {
      key: "EG_PRIVACY",
      label: "Endeavour Group – privacy",
      url: `${EG}/privacy-at-endeavour-group`,
    },
  ],
  "amil-dental": [
    { key: "AMIL_HOME", label: "Amil Dental – home", url: `${AM}/` },
    {
      key: "AMIL_PLANS_FAMILY",
      label: "Plans for individuals and families",
      url: `${AM}/individual-e-familiar/indfamcorretorb2c`,
    },
    {
      key: "AMIL_PLANS_BUSINESS",
      label: "Plans for small and medium companies",
      url: `${AM}/pequenas-e-m%C3%A9dias-empresas/pmecorretorB2C`,
    },
    {
      key: "AMIL_BRONZE",
      label: "Plan – Dental Bronze Doc",
      url: `${AM}/plano-odontologico/dental-bronze-doc-pf/970682_DENTALAPI`,
    },
    {
      key: "AMIL_PRATA",
      label: "Plan – Dental Prata Clareia",
      url: `${AM}/plano-odontologico/dental-prata-clareia-pf/970685_DENTALAPI`,
    },
    {
      key: "AMIL_OURO",
      label: "Plan – Dental Ouro Orto",
      url: `${AM}/plano-odontologico/dental-ouro-orto-pf/970688_DENTALAPI`,
    },
    {
      key: "AMIL_BENEFITS",
      label: "Member benefits",
      url: `${AM}/beneficios-dental`,
    },
    {
      key: "AMIL_PAYMENT",
      label: "Payment options",
      url: `${AM}/formasdepagamento`,
    },
    { key: "AMIL_MEMBER", label: "Member area", url: `${AM}/clientepfpme` },
    { key: "AMIL_CONTACT", label: "Contact us", url: `${AM}/faleconosco` },
    {
      key: "AMIL_PRIVACY",
      label: "Privacy policy",
      url: `${AM}/politicadeprivacidade`,
    },
  ],
};

export const EMAIL_THEMES: Record<string, EmailTheme[]> = {
  "endeavour-group": [
    {
      id: "dan-murphys",
      label: "Dan Murphy's",
      sender: "Dan Murphy's",
      logo: "/brand/danmurphys-logo.svg",
      band: "#1c4220",
      bandInk: "#ffffff",
      ink: "#1c4220",
      button: "#1c4220",
      buttonInk: "#ffffff",
      canvas: "#f3f1ea",
      panel: "#eef2ec",
      font: "serif",
      chevron: true,
      radius: 2,
      homeKey: "DM_HOME",
      nav: [
        { label: "Wine", key: "DM_WINE" },
        { label: "Beer", key: "DM_BEER" },
        { label: "Spirits", key: "DM_SPIRITS" },
        { label: "My Dan's", key: "DM_MY_DANS" },
      ],
      notice:
        "Liquor Act: it is against the law to sell or supply alcohol to, or to obtain alcohol on behalf of, a person under 18. Please enjoy responsibly.",
    },
    {
      id: "endeavour-group",
      label: "Endeavour Group (corporate)",
      sender: "Endeavour Group",
      logo: "/brand/endeavour-group-white.svg",
      band: "#14364a",
      bandInk: "#ffffff",
      ink: "#14364a",
      button: "#14364a",
      buttonInk: "#ffffff",
      canvas: "#f2f4f6",
      panel: "#eef3f6",
      font: "sans",
      chevron: true,
      radius: 4,
      homeKey: "EG_HOME",
      nav: [
        { label: "Our brands", key: "EG_BRANDS" },
        { label: "News", key: "EG_NEWS" },
        { label: "Sustainability", key: "EG_SUSTAINABILITY" },
        { label: "Careers", key: "EG_CAREERS" },
      ],
    },
  ],
  "amil-dental": [
    {
      id: "amil-dental",
      label: "Amil Dental",
      sender: "Amil Dental",
      logo: "/brand/amil-dental-white.png",
      band: "#461bff",
      bandInk: "#ffffff",
      ink: "#2d1299",
      button: "#461bff",
      buttonInk: "#ffffff",
      accent: "#00adff",
      canvas: "#f4f2ff",
      panel: "#eef9ff",
      font: "sans",
      chevron: false,
      radius: 24,
      homeKey: "AMIL_HOME",
      nav: [
        { label: "Plans", key: "AMIL_PLANS_FAMILY" },
        { label: "For companies", key: "AMIL_PLANS_BUSINESS" },
        { label: "Benefits", key: "AMIL_BENEFITS" },
        { label: "Contact", key: "AMIL_CONTACT" },
      ],
      notice:
        "Plans are subject to eligibility, coverage rules and waiting periods (carência) described on the official website.",
    },
  ],
};

/** The client's link table: its known pages first, then any links its administrator added. */
export function clientLinks(b: Brand): ClientLink[] {
  const out: ClientLink[] = [...(CLIENT_LINKS[b.template || ""] || [])];
  const seen = new Set(out.map((l) => l.url));
  const add = (label: string, url: string) => {
    if (!/^https:\/\//i.test(url) || seen.has(url)) return;
    seen.add(url);
    out.push({
      key: "LINK_" + (out.length + 1),
      label,
      url,
    });
  };
  for (const l of b.links || []) add(l.label, l.url);
  if (b.website) add(`${b.displayName || "Client"} website`, b.website);
  return out;
}

/** Email kits for the client: its brand kits, or one made from its colours and logo. */
export function emailThemes(b: Brand): EmailTheme[] {
  const own = EMAIL_THEMES[b.template || ""];
  if (own) return own;
  const color = b.color || "#312d2a";
  return [
    {
      id: "client",
      label: b.displayName || "Client",
      sender: b.displayName || "",
      logo: b.logos?.onDark,
      band: color,
      bandInk: "#ffffff",
      ink: color,
      button: b.accent || color,
      buttonInk: "#ffffff",
      canvas: "#f4f4f2",
      panel: "#f4f4f2",
      font: "sans",
      chevron: false,
      radius: 6,
      homeKey: clientLinks(b)[0]?.key || "",
    },
  ];
}

export const linkUrl = (b: Brand, key: string) =>
  clientLinks(b).find((l) => l.key === key)?.url || "";

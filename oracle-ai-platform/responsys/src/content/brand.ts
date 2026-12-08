/**
 * Brand kits for the creative builder (decision D10). A neutral kit built from the account's
 * brand settings is the default; the Amil Dental kit exists only as an explicitly selected
 * example pack. No account is rebranded as Amil (or Oracle) unless it selects that pack.
 */
export interface BrandKit {
  name: string;
  wordmark: [string, string];
  domain: string;
  senderName: string;
  memberAreaLabel: string | null;
  trustItems: [string, string, string][];
  facts: [string, string][];
  appBanner: { title: string; subtitle: string; cardLabel: string } | null;
  shortLinkDomain: string;
  iconUrl: string | null;
  smsSender: string;
  /** Other accounts: colours read from the official website (made readable under white text). */
  colors?: { primary: string; accent: string } | null;
  /** Other accounts: the logo read from the official website (image data or HTTPS address). */
  logo?: string | null;
}

export interface AccountBrandSettings {
  name?: string;
  senderName?: string;
  domain?: string;
  officialWebsite?: string;
  profile?: { primaryColor?: string; accentColor?: string; logo?: string };
}

const HEX = /^#[0-9a-f]{6}$/i;
const channels = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function luminance(h: string) {
  const [r = 0, g = 0, b = 0] = channels(h).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const darken = (h: string, f: number) => `#${channels(h).map((v) => Math.round(v * (1 - f)).toString(16).padStart(2, '0')).join('')}`;
/** The same hue, darkened until white text on it is easy to read (WCAG AA, 4.5:1). */
export function readableUnderWhite(h: string): string {
  let c = h.toLowerCase();
  for (let i = 0; i < 14 && 1.05 / (luminance(c) + 0.05) < 4.5; i++) c = darken(c, 0.1);
  return c;
}

/** Email colours from the website: the brand colour for the hero and links, the accent for buttons. */
export function brandColours(p?: AccountBrandSettings['profile']): { primary: string; accent: string } | null {
  if (!p?.primaryColor || !HEX.test(p.primaryColor)) return null;
  const primary = readableUnderWhite(p.primaryColor);
  const accent = p.accentColor && HEX.test(p.accentColor) && p.accentColor.toLowerCase() !== p.primaryColor.toLowerCase() ? readableUnderWhite(p.accentColor) : darken(primary, 0.25);
  return { primary, accent };
}

function hostOf(url?: string) {
  try { return url ? new URL(url).hostname.replace(/^www\./, '') : undefined; } catch { return undefined; }
}

export function neutralBrand(accountName: string, b: AccountBrandSettings = {}): BrandKit {
  const name = b.name?.trim() || accountName;
  const domain = b.domain?.trim() || hostOf(b.officialWebsite) || 'example.com';
  const logo = b.profile?.logo && /^(https:\/\/|data:image\/(png|jpeg|webp|gif|svg\+xml);base64,)/i.test(b.profile.logo) ? b.profile.logo : null;
  return {
    name,
    wordmark: [name, ''],
    domain,
    senderName: b.senderName?.trim() || name,
    memberAreaLabel: 'My account',
    trustItems: [],
    facts: [],
    appBanner: null,
    shortLinkDomain: `go.${domain}`,
    iconUrl: null,
    smsSender: name.slice(0, 11).toUpperCase(),
    colors: brandColours(b.profile),
    logo,
  };
}

/** Example pack only: content rebuilt from the Amil Dental files supplied with the original app. */
export const AMIL_EXAMPLE_BRAND: BrandKit = {
  name: 'Amil Dental (example pack)',
  wordmark: ['amil', ' dental'],
  domain: 'amildental.com.br',
  senderName: 'Amil Dental',
  memberAreaLabel: 'Member area',
  trustItems: [
    ['&#129463;', '40,000+', 'service points'],
    ['&#9201;', '24h', 'emergency care'],
    ['&#128205;', 'Nationwide', 'coverage'],
  ],
  facts: [
    ['2.3M', 'members'],
    ['40k+', 'service points'],
    ['40 years', 'in dental care'],
  ],
  appBanner: { title: 'Everything in the Amil Clientes app', subtitle: 'Digital member card · Boleto &amp; PIX · Find a dentist', cardLabel: 'amil<br>card' },
  shortLinkDomain: 'amil.co',
  iconUrl: 'https://www.amildental.com.br/favicon.ico',
  smsSender: 'AMIL',
};

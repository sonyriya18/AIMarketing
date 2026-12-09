// Reads a client's official website to fill its branding when the account is added as "Other
// account": logo, brand colour, short description, main pages and headings (as cited facts).
// Only public HTTPS addresses are read (no credentials, ports or private networks); every page has
// a size and time limit. What the website says is business context, never campaign results.
import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { isIP } from "node:net";
import type { Brand, BrandFact, BrandLink } from "../shared/clients";
import { safeSvgData } from "./brand";
import { detectIndustry } from "../shared/industry";

const UA =
  "Mozilla/5.0 (compatible; CXMarketingHub/1.0; official business website reader)";
/** Some websites only answer browsers; used as a second try after HTTP 403. */
export const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const PAGE_LIMIT = 1_500_000;
const LOGO_LIMIT = 200_000;

export function publicIPv4(ip: string) {
  if (isIP(ip) !== 4) return false;
  const [a, b] = ip.split(".").map(Number);
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a! >= 224 ||
    (a === 100 && b! >= 64 && b! <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b! >= 16 && b! <= 31) ||
    (a === 192 && (b === 168 || b === 0 || b === 2)) ||
    (a === 198 && (b === 18 || b === 19 || b === 51)) ||
    (a === 203 && b === 0)
  );
}

export function checkWebsite(value: string): URL {
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    (url.port && url.port !== "443") ||
    isIP(url.hostname) ||
    !url.hostname.includes(".")
  )
    throw new Error("Use the public https:// address of the business website");
  url.hash = "";
  return url;
}

const site = (h: string) => h.toLowerCase().replace(/^www\./, "");

type Got = { url: string; type: string; body: Buffer };

/** One GET with the address pinned to a checked public IP; redirects stay on the same website. */
async function get(
  url: URL,
  accept: string,
  limit: number,
  signal: AbortSignal,
  home: string,
  hops = 0,
  ua = UA,
): Promise<Got> {
  checkWebsite(url.href);
  const all = await lookup(url.hostname, { family: 4, all: true });
  if (!all.length || all.some((a) => !publicIPv4(a.address)))
    throw new Error("The website must use public addresses");
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        signal,
        family: 4,
        headers: {
          "User-Agent": ua,
          Accept: accept,
          "Accept-Language": "en;q=0.9,*;q=0.5",
        },
        lookup: (_h, _o, cb) => cb(null, all[0]!.address, 4),
      },
      (res) => {
        const code = res.statusCode || 0;
        if (code >= 300 && code < 400 && res.headers.location) {
          res.resume();
          const next = new URL(res.headers.location, url);
          // Logos may sit on a CDN; pages must stay on the business website.
          if (hops >= 4 || (accept.startsWith("text/html") && site(next.hostname) !== home))
            return reject(new Error("The website redirects elsewhere"));
          get(next, accept, limit, signal, home, hops + 1, ua).then(resolve, reject);
          return;
        }
        if (code !== 200) {
          res.resume();
          return reject(new Error(`The website answered HTTP ${code}`));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > limit) req.destroy(new Error("Too large"));
          else chunks.push(c);
        });
        res.on("error", reject);
        res.on("end", () =>
          resolve({
            url: url.href,
            type: String(res.headers["content-type"] || "").toLowerCase(),
            body: Buffer.concat(chunks),
          }),
        );
      },
    );
    req.on("error", reject);
    req.end();
  });
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  hellip: "…",
};
export function decode(s: string) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => safeChar(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => safeChar(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}
const safeChar = (n: number) =>
  n > 31 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
const text = (html: string) =>
  decode(html.replace(/<[^>]+>/g, " ")).slice(0, 400);

function attrs(tag: string) {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([a-zA-Z_:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g))
    out[m[1]!.toLowerCase()] = decode(m[3] ?? m[4] ?? m[5] ?? "");
  return out;
}
const tags = (html: string, name: string) =>
  [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map((m) =>
    attrs(m[0]),
  );

function meta(html: string, ...keys: string[]) {
  const all = tags(html, "meta");
  for (const k of keys) {
    const hit = all.find(
      (a) => (a.property || a.name || a.itemprop || "").toLowerCase() === k,
    );
    if (hit?.content?.trim()) return hit.content.trim();
  }
  return "";
}

export function hexColour(v: string | undefined) {
  const m = (v || "").trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return undefined;
  const h = m[1]!.length === 3 ? [...m[1]!].map((c) => c + c).join("") : m[1]!;
  const c = "#" + h.toLowerCase();
  // White, black and near-greys say nothing about the brand.
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  if (Math.max(r!, g!, b!) - Math.min(r!, g!, b!) < 24) return undefined;
  return c;
}

/** The page's own saturated colours, most used first (fallback brand colour and accent). */
function cssColours(html: string) {
  const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>|style\s*=\s*"([^"]*)"/gi)]
    .map((m) => m[1] || m[2] || "")
    .join(" ");
  const count = new Map<string, number>();
  for (const m of css.matchAll(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi)) {
    const c = hexColour(m[0]);
    if (c) count.set(c, (count.get(c) || 0) + 1);
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
}

function cleanSvg(svg: string) {
  return svg
    .replace(/<(script|foreignObject|iframe)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/(href\s*=\s*["'])(?!#)[^"']*(["'])/gi, "$1#$2");
}

export interface SiteRead {
  name?: string;
  summary?: string;
  color?: string;
  /** A second brand colour (buttons, highlights), when the page uses one. */
  accent?: string;
  /** Readable page text (for detecting the industry). */
  text: string;
  logoCandidates: string[];
  inlineLogo?: string;
  links: BrandLink[];
  headings: string[];
}

/** Everything useful in one page of HTML (pure: no network). */
export function readHtml(html: string, pageUrl: string): SiteRead {
  const base = new URL(pageUrl);
  const head = html.slice(0, 200_000);
  const abs = (v: string | undefined) => {
    if (!v) return "";
    try {
      const u = new URL(v.trim().split(/\s+/)[0]!, base);
      return u.protocol === "https:" || u.protocol === "http:"
        ? u.href.replace(/^http:/, "https:")
        : "";
    } catch {
      return "";
    }
  };
  const title = decode(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "");
  const name =
    meta(head, "og:site_name", "application-name", "apple-mobile-web-app-title") ||
    title.split(/\s[|–—-]\s/).map((s) => s.trim()).filter(Boolean).pop() ||
    "";
  const summary = meta(head, "description", "og:description", "twitter:description");
  const palette = cssColours(html);
  const color =
    hexColour(meta(head, "theme-color", "msapplication-tilecolor", "msapplication-navbutton-color")) ||
    palette[0];
  const accent = palette.find((c) => c !== color);

  const candidates: string[] = [];
  // 1. The organisation's logo from structured data.
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    const l = m[1]!.match(/"logo"\s*:\s*(?:\{[^}]*?"url"\s*:\s*)?"([^"]+)"/);
    if (l) candidates.push(abs(l[1]));
  }
  // 2. Images marked as the logo (header first, because it comes first in the page).
  for (const a of tags(html, "img")) {
    const label = `${a.class || ""} ${a.id || ""} ${a.alt || ""} ${a.src || ""} ${a["data-src"] || ""}`;
    if (/logo|brand/i.test(label) && !/partner|award|sponsor|footer|payment|app-?store|google-?play/i.test(label))
      candidates.push(abs(a.src || a["data-src"] || a.srcset || a["data-srcset"]));
  }
  // 3. Icons the business publishes for its own site.
  const icons = tags(head, "link").filter((a) => /icon/i.test(a.rel || ""));
  const size = (a: Record<string, string>) => Number((a.sizes || "").split("x")[0]) || 0;
  for (const a of icons
    .filter((a) => /apple-touch-icon/i.test(a.rel || ""))
    .sort((x, y) => size(y) - size(x)))
    candidates.push(abs(a.href));
  candidates.push(abs(meta(head, "og:logo")));
  for (const a of icons.filter((a) => /\.(svg|png)(\?|$)/i.test(a.href || "") || /svg|png/.test(a.type || "")))
    candidates.push(abs(a.href));

  // An inline SVG logo (common on modern sites) can be used directly.
  let inlineLogo: string | undefined;
  const svg = html.match(
    /<(?:a|div|span)\b[^>]*(?:class|id|aria-label)\s*=\s*["'][^"']*logo[^"']*["'][^>]*>\s*(?:<[^>]+>\s*){0,3}(<svg\b[\s\S]*?<\/svg>)/i,
  )?.[1] || html.match(/<svg\b[^>]*(?:class|id|aria-label)\s*=\s*["'][^"']*logo[^"']*["'][\s\S]*?<\/svg>/i)?.[0];
  if (svg && svg.length < 120_000) {
    let s = cleanSvg(svg);
    if (!/xmlns=/.test(s)) s = s.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    const data = "data:image/svg+xml;base64," + Buffer.from(s).toString("base64");
    if (safeSvgData(data)) inlineLogo = data;
  }

  // Main pages: the site's own navigation links, with their visible labels.
  const nav =
    [...html.matchAll(/<(nav|header)\b[\s\S]*?<\/\1>/gi)].map((m) => m[0]).join(" ") || html;
  const links: BrandLink[] = [];
  const seen = new Set<string>();
  for (const m of nav.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const a = attrs(m[1]!);
    const label = text(m[2]!) || a["aria-label"] || a.title || "";
    const href = abs(a.href);
    if (!href || !label || label.length < 3 || label.length > 40) continue;
    const u = new URL(href);
    if (site(u.hostname) !== site(base.hostname) || u.pathname === "/" || u.pathname === base.pathname) continue;
    if (/log ?in|sign ?in|register|cart|search|menu|skip to|close|cookie|privacy|terms|careers? portal/i.test(label)) continue;
    if (/\.(pdf|jpe?g|png|zip|docx?)$/i.test(u.pathname)) continue;
    const key = u.pathname.replace(/\/$/, "");
    if (seen.has(key)) continue;
    seen.add(key);
    u.search = "";
    links.push({ label: label.slice(0, 80), url: u.href });
    if (links.length >= 8) break;
  }

  const headings = [...html.matchAll(/<h([12])\b[^>]*>([\s\S]*?)<\/h\1>/gi)]
    .map((m) => text(m[2]!))
    .filter((h) => h.length >= 8 && h.length <= 160 && !/cookie|javascript|browser/i.test(h));

  return {
    name: name ? name.slice(0, 120) : undefined,
    summary: summary ? decode(summary).slice(0, 600) : undefined,
    color,
    accent,
    text: decode(
      html
        .replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]+>/g, " "),
    ).slice(0, 8000),
    logoCandidates: [...new Set(candidates.filter(Boolean))].slice(0, 8),
    inlineLogo,
    links,
    headings: [...new Set(headings)].slice(0, 8),
  };
}

const IMAGE = /^image\/(png|jpeg|webp|svg\+xml|gif)/;

async function logoData(urls: string[], signal: AbortSignal) {
  for (const u of urls) {
    try {
      const target = new URL(u);
      const got = await get(target, "image/*", LOGO_LIMIT, signal, site(target.hostname));
      const type = got.type.split(";")[0]!.trim();
      if (!IMAGE.test(type) || got.body.length < 100) continue;
      const body =
        type === "image/svg+xml"
          ? Buffer.from(cleanSvg(got.body.toString("utf8")))
          : got.body;
      const data = `data:${type};base64,${body.toString("base64")}`;
      if (type === "image/svg+xml" && !safeSvgData(data)) continue;
      return { data, url: target.href };
    } catch {
      /* try the next candidate */
    }
  }
  return undefined;
}

export interface WebsiteBrand {
  ok: boolean;
  message: string;
  brand: Partial<Brand>;
}

/** Reads the home page (and its About page, when there is one) and returns branding to merge. */
export async function readWebsiteBrand(
  website: string,
  displayName: string,
  timeoutMs = 20_000,
): Promise<WebsiteBrand> {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const url = checkWebsite(website);
    const signal = AbortSignal.timeout(timeoutMs);
    const home = site(url.hostname);
    const page = await get(url, "text/html,application/xhtml+xml", PAGE_LIMIT, signal, home);
    if (!page.type.includes("html")) throw new Error("Not a web page");
    const html = page.body.toString("utf8");
    const r = readHtml(html, page.url);
    const about = r.links.find((l) => /about|who we are|our company|company/i.test(l.label));
    let aboutRead: SiteRead | undefined;
    if (about)
      try {
        const p = await get(new URL(about.url), "text/html", PAGE_LIMIT, signal, home);
        aboutRead = readHtml(p.body.toString("utf8"), p.url);
      } catch {
        /* the home page is enough */
      }
    // Common icon addresses come last, when the page names no logo.
    const tries = [...r.logoCandidates, new URL("/apple-touch-icon.png", page.url).href];
    const got = await logoData(tries, signal);
    const logo = got?.data || r.inlineLogo;
    const facts: BrandFact[] = [];
    const add = (t: string | undefined, source: string) => {
      if (t && facts.length < 10 && !facts.some((f) => f.text === t))
        facts.push({ id: `W${facts.length + 1}`, text: t.slice(0, 400), source });
    };
    add(r.summary, page.url);
    for (const h of r.headings) add(h, page.url);
    if (aboutRead && about) {
      add(aboutRead.summary, about.url);
      for (const h of aboutRead.headings.slice(0, 3)) add(h, about.url);
    }
    const name = displayName || r.name || url.hostname;
    const brand: Partial<Brand> = {
      summary:
        r.summary ||
        aboutRead?.summary ||
        `${name}: official website ${url.hostname}.`,
      facts,
      links: [{ label: `${name} website`, url: url.href }, ...r.links].slice(0, 10),
      researchedOn: today,
    };
    if (logo) brand.logos = { primary: logo };
    // The logo's own address, for emails sent from the Oracle applications (they need a link).
    if (got?.url) brand.logoSource = got.url;
    if (r.color) brand.color = r.color;
    if (r.accent) brand.accent = r.accent;
    // The industry the website describes: it chooses the journeys, wording and recommendations.
    brand.industry = detectIndustry(
      [r.summary, ...r.headings, ...r.links.map((l) => l.label), r.text, aboutRead?.summary, aboutRead?.text]
        .filter(Boolean)
        .join(" \n "),
    );
    const found = [brand.industry && brand.industry !== "general" && `${brand.industry} business`, logo && "logo", r.color && "brand colour", r.links.length && `${r.links.length} pages`, facts.length && `${facts.length} facts`].filter(Boolean);
    return {
      ok: true,
      message: found.length
        ? `Read ${url.hostname}: ${found.join(", ")}.`
        : `Read ${url.hostname}, but it shows little readable content.`,
      brand,
    };
  } catch (e) {
    return {
      ok: false,
      message: `The website could not be read (${(e as Error).message || "no answer"}). Add a logo and details in the Provider console, or try again.`,
      brand: {},
    };
  }
}

/** Merges what the website says into a brand, keeping anything an administrator set. */
export function mergeWebsiteBrand(brand: Brand, found: Partial<Brand>): Brand {
  return {
    ...brand,
    summary: brand.summary || found.summary,
    color: brand.color || found.color,
    accent: brand.accent || found.accent,
    industry: brand.industry || found.industry,
    logoSource: brand.logos?.primary ? brand.logoSource : found.logoSource || brand.logoSource,
    logos: brand.logos?.primary ? brand.logos : found.logos || brand.logos,
    facts: brand.facts?.length ? brand.facts : found.facts,
    links:
      (brand.links?.length || 0) > 1 ? brand.links : found.links || brand.links,
    researchedOn: found.researchedOn || brand.researchedOn,
  };
}

type Db = { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> };

/**
 * Reads the website of one company ("Other account" or any company with a website and no client
 * template) and stores what it found. With `refresh`, what the website says replaces the earlier
 * website reading; otherwise only empty fields are filled.
 */
export async function enrichCompany(db: Db, wid: string, refresh = false, timeoutMs = 20_000) {
  const { rows } = await db.query("SELECT name,brand FROM workspaces WHERE id=$1", [wid]);
  const w = rows[0];
  const brand: Brand = w?.brand || {};
  const website = brand.website || brand.responsysWebsite;
  if (!w || !website) return { ok: false, message: "Add the official website first." };
  const read = await readWebsiteBrand(website, brand.displayName || w.name, timeoutMs);
  if (!read.ok) return read;
  const base: Brand = refresh
    ? { ...brand, summary: undefined, facts: undefined, links: undefined, logos: brand.template ? brand.logos : undefined, color: brand.template ? brand.color : undefined, accent: brand.template ? brand.accent : undefined, logoSource: undefined }
    : brand;
  const next = mergeWebsiteBrand(base, read.brand);
  await db.query("UPDATE workspaces SET brand=$2 WHERE id=$1", [wid, JSON.stringify(next)]);
  return read;
}

/** At start: companies with a website that was never read get their branding in the background. */
export async function enrichUnreadCompanies(db: Db) {
  const { rows } = await db.query(
    "SELECT id FROM workspaces WHERE COALESCE(brand->>'template','')='' AND COALESCE(brand->>'website',brand->>'responsysWebsite','')<>'' AND brand->>'researchedOn' IS NULL",
  );
  for (const r of rows) await enrichCompany(db, r.id).catch(() => undefined);
  return rows.length;
}

/** The same pinned, size-limited GET for other public files of the business (shop feeds). */
export { get as safeGet };

// Cards for the pages an official website links to from its home page: news articles, brand pages
// and key menu pages. Each card uses the page's own title and description; no prices, nothing
// invented. The same rules as the Responsys website reader (responsys/server/modules/insights/business-offers.ts).

export const PAGE_GROUPS = { brands: "Brands", news: "Latest news", pages: "Pages" } as const;
export type PageGroup = (typeof PAGE_GROUPS)[keyof typeof PAGE_GROUPS];
export interface PageCandidate {
  url: string;
  text: string;
  group: PageGroup;
}
export interface PageCard {
  url: string;
  title: string;
  description: string;
  group: PageGroup;
}

const BRAND_PATH = /^\/(our-)?brands?\/[a-z0-9-]{2,60}\/?$/i;
const NEWS_PATH = /^\/(news|news-and-media|newsroom|media|blog|blogs|stories|insights|articles|noticias|imprensa|press-releases)\/[a-z0-9-]{8,160}\/?$/i;
const SKIP_PATH =
  /(^|\/)(home|index|contact|contact-us|contato|fale-conosco|careers?|jobs|vagas|trabalhe-conosco|privacy[a-z-]*|privacidade|terms[a-z-]*|termos[a-z-]*|legal|cookies?[a-z-]*|login|log-in|signin|sign-in|register|account|my-account|conta|cart|carrinho|checkout|search|busca|sitemap[a-z.]*|accessibility|acessibilidade|investors?|investor-relations|investidores|ri|about|about-us|sobre|quem-somos|news|news-and-media|newsroom|media|blog|blogs|press|imprensa|faq|help|ajuda|wp-admin|wp-login\.php|feed|tag|author)(\/|$)/i;
const GENERIC_TEXT = /^(learn more|read more|find out more|see more|view more|more|explore|shop now|saiba mais|leia mais|ver mais|veja mais|click here|here|menu|close|open|next|previous|skip to content)$/i;

const entities = (v: string) =>
  v
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => (Number(n) <= 0x10ffff ? String.fromCodePoint(Number(n)) : " "))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&rsquo;|&lsquo;/g, "’")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
const textOf = (v: string) =>
  entities(v.replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
const meta = (html: string, names: string[]) => {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = tag.match(/\b(?:name|property)=["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (key && names.includes(key)) {
      const v = tag.match(/\bcontent=["']([^"']*)["']/i)?.[1];
      if (v && textOf(v)) return textOf(v);
    }
  }
  return "";
};

/** Same-site links on the home page that may become cards (pure; no fetching). */
export function pageCandidates(html: string, pageUrl: string): PageCandidate[] {
  const origin = new URL(pageUrl).origin;
  const body = html.replace(/<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<!--[^]*?-->/g, " ");
  const navs = [...body.matchAll(/<(nav|header)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => m[2]!).join(" ");
  const out: PageCandidate[] = [];
  const take = (part: string, navOnly: boolean) => {
    for (const m of part.matchAll(/<a\b[^>]*href=["']([^"'#?]+)["'][^>]*>([\s\S]{1,4000}?)<\/a>/gi)) {
      let url: URL;
      try {
        url = new URL(entities(m[1]!), origin);
      } catch {
        continue;
      }
      if (url.origin !== origin || url.protocol !== "https:" || /\.(pdf|jpe?g|png|gif|webp|zip|xml|json|docx?|xlsx?)$/i.test(url.pathname)) continue;
      const path = url.pathname.replace(/\/+$/, "") || "/";
      const text = textOf(m[2]!).slice(0, 120);
      const group: PageGroup = BRAND_PATH.test(path) ? PAGE_GROUPS.brands : NEWS_PATH.test(path) ? PAGE_GROUPS.news : PAGE_GROUPS.pages;
      if (group === PAGE_GROUPS.pages && (!navOnly || path === "/" || SKIP_PATH.test(path) || path.split("/").length > 3)) continue;
      if (out.some((c) => c.url === `${origin}${path}`)) continue;
      out.push({ url: `${origin}${path}`, text: GENERIC_TEXT.test(text) ? "" : text, group });
    }
  };
  take(navs, true);
  take(body, false);
  const limit: Record<string, number> = { [PAGE_GROUPS.brands]: 8, [PAGE_GROUPS.news]: 6, [PAGE_GROUPS.pages]: 6 };
  return out.filter((c) => (limit[c.group] = (limit[c.group] ?? 0) - 1) >= 0);
}

/**
 * Cards from the pages as opened (final URL after redirects). Pages that land on the home page, repeat
 * another card or have no description of their own are left out. Order: news, brands, key pages.
 */
export function pageCards(pages: { candidate: PageCandidate; url: string; html: string }[], homeUrl: string, homeHtml: string): PageCard[] {
  const home = new URL(homeUrl);
  const homeDescription = meta(homeHtml, ["description", "og:description"]);
  const siteName = meta(homeHtml, ["og:site_name"]);
  const found: PageCard[] = [];
  const count: Record<string, number> = {};
  for (const page of pages) {
    let url: URL;
    try {
      url = new URL(page.url);
    } catch {
      continue;
    }
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (url.origin !== home.origin || path === "/" || /^\/(home|index(\.html?)?)$/i.test(path) || found.some((o) => o.url === url.href)) continue;
    const group = page.candidate.group;
    if ((count[group] ?? 0) >= 6) continue;
    const h1 = page.html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
    const own = meta(page.html, ["og:title"]) || (h1 ? textOf(h1) : "") || textOf(page.html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
    // News link text is often a whole teaser; the article's own title is clearer there.
    let title = group === PAGE_GROUPS.news ? own || page.candidate.text : page.candidate.text || own;
    if (siteName) title = title.replace(new RegExp(`\\s*[|–—-]\\s*${siteName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i"), "");
    title = title.replace(/\s*[|–—]\s*[^|–—]{2,40}$/, "").trim().slice(0, 120);
    let description = meta(page.html, ["description", "og:description"]);
    if (description === homeDescription) description = "";
    if (!description)
      description = (page.html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/gi) ?? []).map(textOf).find((p) => p.length >= 60 && p.length <= 400) ?? "";
    if (!title || title.length < 2 || !description || found.some((o) => o.title === title)) continue;
    count[group] = (count[group] ?? 0) + 1;
    found.push({ url: url.href, title, description: description.slice(0, 300), group });
  }
  const order: string[] = [PAGE_GROUPS.news, PAGE_GROUPS.brands, PAGE_GROUPS.pages];
  return found.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
}

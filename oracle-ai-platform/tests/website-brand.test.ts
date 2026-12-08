import { describe, expect, it } from "vitest";
import {
  checkWebsite,
  hexColour,
  mergeWebsiteBrand,
  publicIPv4,
  readHtml,
} from "../server/website-brand";

const HTML = `<!doctype html><html><head>
<title>Insurance, Banking &amp; Super | Suncorp</title>
<meta name="description" content="Car, home and travel insurance, banking and more from Suncorp.">
<meta name="theme-color" content="#004851">
<link rel="icon" href="/favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<script type="application/ld+json">{"@type":"Organization","name":"Suncorp","logo":"https://www.suncorp.com.au/etc/logo.png"}</script>
</head><body>
<header><a class="site-logo" href="/"><img src="/content/suncorp-logo.svg" alt="Suncorp logo"></a>
<nav><a href="/insurance/car.html">Car insurance</a><a href="/insurance/home.html">Home insurance</a>
<a href="/banking.html">Banking</a><a href="/login">Log in</a><a href="https://other.example.com/x">Partner</a>
<a href="/about-us.html">About us</a><a href="/banking.html">Banking</a></nav></header>
<h1>Insurance and banking for life's moments</h1><h2>Get a car insurance quote</h2><h2>Cookie settings</h2>
<img src="/img/award-logo.png" alt="award logo">
</body></html>`;

describe("website branding reader", () => {
  it("reads name, description, colour, logo candidates, pages and headings", () => {
    const r = readHtml(HTML, "https://www.suncorp.com.au/");
    expect(r.name).toBe("Suncorp");
    expect(r.summary).toMatch(/Car, home and travel insurance/);
    expect(r.color).toBe("#004851");
    expect(r.logoCandidates[0]).toBe("https://www.suncorp.com.au/etc/logo.png");
    expect(r.logoCandidates).toContain("https://www.suncorp.com.au/content/suncorp-logo.svg");
    expect(r.logoCandidates).toContain("https://www.suncorp.com.au/apple-touch-icon.png");
    expect(r.logoCandidates.join(" ")).not.toMatch(/award|favicon\.ico/);
    expect(r.links.map((l) => l.label)).toEqual([
      "Car insurance",
      "Home insurance",
      "Banking",
      "About us",
    ]);
    expect(r.headings).toEqual([
      "Insurance and banking for life's moments",
      "Get a car insurance quote",
    ]);
  });

  it("uses an inline SVG logo and strips anything active from it", () => {
    const r = readHtml(
      `<header><a class="logo" href="/"><svg viewBox="0 0 10 10" onload="x()"><script>x()</script><path d="M0 0h10v10z"/></svg></a></header>`,
      "https://www.example.com.au/",
    );
    const svg = Buffer.from(r.inlineLogo!.split(",")[1]!, "base64").toString();
    expect(svg).toMatch(/^<svg xmlns=/);
    expect(svg).not.toMatch(/script|onload/);
  });

  it("ignores greys as brand colours and accepts short hex", () => {
    expect(hexColour("#fff")).toBeUndefined();
    expect(hexColour("#333333")).toBeUndefined();
    expect(hexColour("#0af")).toBe("#00aaff");
    expect(hexColour("red")).toBeUndefined();
  });

  it("only reads public https websites", () => {
    expect(() => checkWebsite("http://www.suncorp.com.au/")).toThrow();
    expect(() => checkWebsite("https://user:pw@www.suncorp.com.au/")).toThrow();
    expect(() => checkWebsite("https://10.0.0.1/")).toThrow();
    expect(() => checkWebsite("https://localhost/")).toThrow();
    expect(checkWebsite("https://www.suncorp.com.au/#x").href).toBe("https://www.suncorp.com.au/");
    expect(publicIPv4("192.168.1.4")).toBe(false);
    expect(publicIPv4("13.54.1.2")).toBe(true);
  });

  it("keeps what an administrator set and fills the rest", () => {
    const b = mergeWebsiteBrand(
      { displayName: "Suncorp", color: "#123456", links: [{ label: "Suncorp website", url: "https://www.suncorp.com.au/" }] },
      {
        color: "#004851",
        summary: "Insurance and banking.",
        logos: { primary: "data:image/png;base64,AAAA" },
        links: [
          { label: "Suncorp website", url: "https://www.suncorp.com.au/" },
          { label: "Banking", url: "https://www.suncorp.com.au/banking.html" },
        ],
        researchedOn: "2026-12-08",
      },
    );
    expect(b.color).toBe("#123456");
    expect(b.summary).toBe("Insurance and banking.");
    expect(b.logos?.primary).toMatch(/^data:image\/png/);
    expect(b.links).toHaveLength(2);
  });
});

// The whole reading, with the network replaced by fixed pages.
import { vi } from "vitest";
import { EventEmitter } from "node:events";
const PAGES: Record<string, { type: string; body: string | Buffer; status?: number; location?: string }> = {
  "https://www.suncorp.com.au/": { type: "text/html; charset=utf-8", body: HTML },
  "https://www.suncorp.com.au/about-us.html": {
    type: "text/html",
    body: '<meta name="description" content="Suncorp is an Australian insurance and banking group."><h1>About Suncorp Group</h1>',
  },
  "https://www.suncorp.com.au/etc/logo.png": { type: "image/png", body: Buffer.alloc(400, 1) },
};
vi.mock("node:dns/promises", () => ({
  lookup: async () => [{ address: "13.54.1.2", family: 4 }],
}));
vi.mock("node:https", () => ({
  request: (url: URL, _o: unknown, cb: (res: any) => void) => {
    const req = new EventEmitter() as any;
    req.destroy = (e: Error) => req.emit("error", e);
    req.end = () => {
      const p = PAGES[url.href];
      const res = new EventEmitter() as any;
      res.statusCode = p ? p.status || 200 : 404;
      res.headers = { "content-type": p?.type || "text/html", location: p?.location };
      res.resume = () => undefined;
      cb(res);
      if (p) res.emit("data", Buffer.from(p.body));
      res.emit("end");
    };
    return req;
  },
}));

describe("reading a whole website", () => {
  it("fills logo, colour, pages and cited facts for a new account", async () => {
    const { readWebsiteBrand } = await import("../server/website-brand");
    const r = await readWebsiteBrand("https://www.suncorp.com.au/", "Suncorp");
    expect(r.ok).toBe(true);
    expect(r.brand.logos?.primary).toMatch(/^data:image\/png;base64,/);
    expect(r.brand.color).toBe("#004851");
    expect(r.brand.links?.[0]).toEqual({ label: "Suncorp website", url: "https://www.suncorp.com.au/" });
    expect(r.brand.links?.map((l) => l.label)).toContain("Car insurance");
    expect(r.brand.facts?.map((f) => f.text)).toContain("About Suncorp Group");
    expect(r.brand.facts?.every((f) => f.source.startsWith("https://www.suncorp.com.au/"))).toBe(true);
    expect(r.message).toMatch(/logo, brand colour, 4 pages/);
    // The industry comes from what the website says (insurance pages and description).
    expect(r.brand.industry).toBe("insurance");
    expect(r.message).toMatch(/insurance business/i);
    expect(r.brand.logoSource).toMatch(/^https:\/\/www\.suncorp\.com\.au\//);
  });
  it("reports an unreadable website plainly", async () => {
    const { readWebsiteBrand } = await import("../server/website-brand");
    const r = await readWebsiteBrand("https://www.unknown-site.com.au/", "X");
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/could not be read/);
  });
});

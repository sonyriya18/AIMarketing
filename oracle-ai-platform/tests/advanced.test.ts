// Advanced builders on the synthetic examples: Eloqua nurture programs (template, validation,
// projection, AI with a simulated provider), Unity activation plans and Infinity journey what-if.
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
vi.mock("../server/http", () => ({ secureRequest: vi.fn() }));
import { secureRequest } from "../server/http";
import * as A from "../server/advanced";
import { CLIENT_TEMPLATES } from "../shared/clients";
import { clientLinks } from "../shared/email-kit";
import { clientExample } from "../server/examples-client";
import { validateEmailProposal, ruleModuleEdit } from "../server/ai";
import { config } from "../server/config";
import { clientDocuments } from "../server/brand";

const load = (app: string) => {
  const d = JSON.parse(readFileSync(`examples/${app}.json`, "utf8"));
  return Array.isArray(d) ? d : d.records;
};
const amil = CLIENT_TEMPLATES.find((t) => t.key === "amil-dental")!.brand;
const endeavour = CLIENT_TEMPLATES.find(
  (t) => t.key === "endeavour-group",
)!.brand;
const facts = (b: typeof amil) => JSON.stringify(b.facts);
const http = vi.mocked(secureRequest);
const reply = (obj: unknown) =>
  ({
    response: new Response(null, { status: 200 }),
    text: JSON.stringify({
      candidates: [
        {
          content: { parts: [{ text: JSON.stringify(obj) }] },
          finishReason: "STOP",
        },
      ],
      usageMetadata: {
        promptTokenCount: 3,
        candidatesTokenCount: 2,
        totalTokenCount: 5,
      },
    }),
  }) as any;
const aiCfg = config({
  NODE_ENV: "test",
  DATA_DIR: ".data/tests-advanced",
  SESSION_SECRET: "test-session-secret-at-least-32-characters",
  ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
  RESPONSYS_DIR: "off",
  AI_PROVIDER: "gemini",
  AI_API_KEY: "test-key",
  AI_MODEL: "configured-model",
  OUTBOUND_HOSTS: "generativelanguage.googleapis.com",
});

describe("Eloqua nurture programs", () => {
  const bm = A.eloquaBenchmarks(load("eloqua"));
  it("measures account rates with their samples", () => {
    expect(bm.rates.delivery.rate).toBeGreaterThan(0.9);
    expect(bm.rates.open.sample).toBeGreaterThan(0);
    expect(bm.rates.leadToMql.rate).toBeGreaterThan(0);
    expect(bm.contacts).toBe(40);
  });
  it("builds a valid client program for every goal; buttons go to specific pages of the client's site", () => {
    for (const brand of [amil, endeavour])
      for (const g of Object.keys(A.GOALS) as A.GoalId[]) {
        const p = A.validateProgram(
          A.programTemplate(g, brand, "x"),
          brand,
          facts(brand),
        );
        const buttons = p.steps.flatMap(
          (s) => s.email?.blocks.filter((b) => b.type === "button") || [],
        );
        expect(buttons.length).toBeGreaterThan(0);
        const known = new Set(clientLinks(brand).map((l) => l.url));
        expect(buttons.every((b) => known.has(b.url))).toBe(true);
        // Not everything to the home page: buttons go to the page they talk about.
        expect(buttons.some((b) => b.url !== brand.website)).toBe(true);
      }
  });
  it("keeps AI program links to the client's link table; link names become page addresses", () => {
    const p = A.programTemplate("welcome", endeavour, "x");
    const e = p.steps.find((s) => s.type === "email")!;
    e.email!.blocks = [
      { type: "heading", text: "Hi", url: "" },
      { type: "button", text: "Brands", url: "EG_BRANDS" },
    ];
    const e2 = p.steps.filter((s) => s.type === "email")[1]!;
    e2.email!.blocks = [
      { type: "button", text: "Go", url: "https://evil.example/x" },
    ];
    const v = A.validateProgram(p, endeavour, facts(endeavour));
    const urls = v.steps
      .filter((s) => s.type === "email")
      .map((s) => s.email!.blocks.find((b) => b.type === "button")!.url);
    expect(urls[0]).toBe("https://www.endeavourgroup.com.au/our-brands");
    expect(urls[1]).toBe(endeavour.website);
  });
  it("projects contacts step by step from measured rates; decisions split the reach", () => {
    const p = A.programTemplate("welcome", amil, "New members");
    const pr = A.projectProgram(p, bm, 1000);
    const d = pr.steps.find((s) => s.id === "d1")!;
    expect(d.yes! + d.no!).toBe(d.reach);
    expect(pr.steps.find((s) => s.id === "e2")!.reach).toBe(d.yes);
    expect(pr.totals.opens).toBeGreaterThan(0);
    expect(pr.totals.mqls).toBeGreaterThanOrEqual(0);
    expect(pr.kind).toBe("projection");
  });
  it("rejects loops, missing steps, invented numbers and foreign links", () => {
    const p = A.programTemplate("welcome", amil, "x");
    const withSubject = (subject: string) => ({
      ...p,
      steps: p.steps.map((s) =>
        s.id === "e1" ? { ...s, email: { ...s.email!, subject } } : s,
      ),
    });
    expect(() =>
      A.validateProgram(withSubject("Save 30% today"), amil, facts(amil)),
    ).toThrow(/number/);
    expect(() =>
      A.validateProgram(
        {
          ...p,
          steps: p.steps.map((s) => (s.id === "w1" ? { ...s, next: "e1" } : s)),
        },
        amil,
        facts(amil),
      ),
    ).toThrow(/loops/);
    expect(() =>
      A.validateProgram(
        {
          ...p,
          steps: p.steps.map((s) =>
            s.id === "w1" ? { ...s, next: "nowhere" } : s,
          ),
        },
        amil,
        facts(amil),
      ),
    ).toThrow(/missing/);
    const phishing = {
      ...p,
      steps: p.steps.map((s) =>
        s.email
          ? {
              ...s,
              email: {
                ...s.email,
                blocks: s.email.blocks.map((b) => ({
                  ...b,
                  url: "https://evil.example/",
                })),
              },
            }
          : s,
      ),
    };
    const v = A.validateProgram(phishing, amil, facts(amil));
    expect(JSON.stringify(v)).not.toContain("evil.example");
  });
  it("uses an AI program when it passes the checks, and the client template when it does not", async () => {
    const good = A.programTemplate("event", amil, "Members");
    http.mockResolvedValueOnce(reply({ ...good, name: "AI event program" }));
    const ok = await A.programWithAI(
      aiCfg,
      "event",
      "Members",
      "",
      amil,
      clientDocuments("Amil", amil),
      bm,
    );
    expect(ok.generator).toBe("ai");
    expect(ok.program.name).toBe("AI event program");
    http.mockResolvedValueOnce(
      reply({
        ...good,
        steps: good.steps.map((s) =>
          s.email
            ? { ...s, email: { ...s.email, subject: "Only 5 seats left" } }
            : s,
        ),
      }),
    );
    const bad = await A.programWithAI(
      aiCfg,
      "event",
      "Members",
      "",
      amil,
      clientDocuments("Amil", amil),
      bm,
    );
    expect(bad.generator).toBe("template");
    expect(bad.note).toMatch(/number/);
  });
});

describe("Unity activation plans", () => {
  const all = load("unity");
  const plan = A.activationPlan(
    all,
    { match: "all", conditions: [{ field: "email", operator: "is_present" }] },
    "2026-10-28T12:00:00Z",
  );
  it("counts who can be reached per channel and why the rest cannot", () => {
    const email = plan.channels[0]!;
    const b = email.blocked;
    expect(
      email.ready + b.missingField + b.denied + b.expired + b.noConsentRecord,
    ).toBe(plan.audienceSize);
    expect(plan.recommendedChannel).toBe("email");
    expect(plan.reachableAny).toBeGreaterThanOrEqual(
      Math.max(plan.channels[0]!.ready, plan.channels[1]!.ready),
    );
    for (const d of plan.destinations)
      expect(d.eligible).toBeLessThanOrEqual(plan.audienceSize);
  });
  it("gives client-aware next steps without AI, and drops AI text that contains numbers", async () => {
    expect(A.activationActions(plan, endeavour).join(" ")).toMatch(
      /18 or over/,
    );
    http.mockResolvedValueOnce(
      reply({
        summary: ["Email reaches most of this audience."],
        actions: ["Lead with email.", "Send to 168 people now."],
      }),
    );
    const ai = await A.activationWithAI(aiCfg, plan, amil, []);
    expect(ai.generator).toBe("ai");
    expect(ai.actions).toEqual(["Lead with email."]);
  });
});

describe("Infinity journey what-if", () => {
  const all = load("infinity");
  const opts = A.journeyOptions({ policy: {} } as any, all);
  it("suggests the funnel in the order visitors act, ending with the conversion", () => {
    expect(opts.conversionEvent).toBe("purchase");
    expect(opts.suggested).toEqual([
      "view_product",
      "add_to_cart",
      "checkout_start",
      "purchase",
    ]);
  });
  it("uses each client's own website events in its sample, with the same counts", () => {
    const eg = clientExample(all, endeavour, "AUD") as any[];
    const o = A.journeyOptions({ policy: {} } as any, eg);
    expect(o.conversionEvent).toBe("submit_application");
    expect(o.suggested).toEqual([
      "view_job_listing",
      "start_application",
      "complete_application_details",
      "submit_application",
    ]);
    const am = A.journeyOptions(
      { policy: {} } as any,
      clientExample(all, amil, "BRL") as any[],
    );
    expect(am.suggested).toEqual([
      "view_dental_plan",
      "choose_plan",
      "start_online_contracting",
      "contract_plan",
    ]);
    const count = (rs: any[], e: string) =>
      rs.filter((r) => r.type === "event" && r.event === e).length;
    expect(count(eg, "submit_application")).toBe(count(all, "purchase"));
    expect(
      eg.some((r: any) => /cart|checkout|purchase|product/.test(r.event || "")),
    ).toBe(false);
    // Rule-based fixes speak about job applications and plans, not shopping carts.
    expect(A.ruleFixes("start application")[0]).toMatch(/application form/);
    expect(A.ruleFixes("view job listing")[0]).toMatch(/job listing/);
    expect(A.ruleFixes("choose plan")[0]).toMatch(/plans side by side/);
  });
  it("projects conversions when a step improves and keeps measured numbers unchanged", () => {
    const f = A.journeyFunnel(all, opts.suggested);
    const base = A.journeyWhatIf(f, {});
    expect(base.gain).toBe(0);
    expect(base.measured.conversions).toBe(f.stages.at(-1)!.sessions);
    const w = A.journeyWhatIf(f, { 3: 10 });
    expect(w.projected.conversions).toBeGreaterThan(w.measured.conversions);
    expect(w.rows[3]!.newRate).toBeCloseTo(w.rows[3]!.rate! + 10, 1);
  });
  it("suggests fixes per step (AI must not add numbers; client tip only on the weakest step)", async () => {
    const f = A.journeyFunnel(all, opts.suggested);
    const w = A.journeyWhatIf(f, {});
    const ev = A.stageEvidence(all, f);
    const rule = await A.journeyFixesWithAI(
      { ...aiCfg, aiProvider: "none" },
      w,
      ev,
      amil,
      [],
    );
    const withTip = rule.steps.filter((s) =>
      s.fixes.some((x) => /carências/.test(x)),
    );
    expect(withTip.map((s) => s.step)).toEqual([w.weakestStep]);
    http.mockResolvedValueOnce(
      reply({
        steps: [
          {
            step: "add to cart",
            fixes: [
              "Show delivery costs on the cart page.",
              "Cut 3 form fields.",
            ],
          },
        ],
      }),
    );
    const ai = await A.journeyFixesWithAI(aiCfg, w, ev, amil, []);
    expect(ai.generator).toBe("ai");
    expect(ai.steps).toEqual([
      { step: "add to cart", fixes: ["Show delivery costs on the cart page."] },
    ]);
  });
});

describe("Eloqua email modules and link table", () => {
  const before = {
    subject: "Hello",
    preheader: "",
    blocks: [
      { type: "heading" as const, text: "Hi", url: "" },
      {
        type: "button" as const,
        text: "Go",
        url: "https://www.endeavourgroup.com.au/",
      },
    ],
  };
  const links = clientLinks(endeavour);
  it("accepts 2-column and bullet modules with links from the link table only", () => {
    const { email } = validateEmailProposal(
      {
        subject: "Hello",
        preheader: "",
        blocks: [
          { type: "bullets", text: "Wine\nBeer", url: "https://evil.example" },
          {
            type: "columns",
            text: "Wine\nReds and whites.",
            url: "EG_NEWS",
            text2: "Beer\nLocal and craft.",
            url2: "https://evil.example/beer",
          },
          {
            type: "button",
            text: "Careers",
            url: "https://www.endeavourgroup.com.au/careers",
          },
        ],
      },
      before,
      "add a 2 column module",
      [],
      links,
    );
    expect(email.blocks[0]).toMatchObject({ type: "bullets", url: "" });
    expect(email.blocks[1]).toMatchObject({
      type: "columns",
      url: "https://www.endeavourgroup.com.au/news-and-media",
      text2: "Beer\nLocal and craft.",
      url2: "",
    });
    expect(email.blocks[2]!.url).toBe(
      "https://www.endeavourgroup.com.au/careers",
    );
  });
  it("every client has specific pages, all on its official sites over https", () => {
    for (const b of [amil, endeavour]) {
      const ls = clientLinks(b);
      expect(ls.length).toBeGreaterThan(8);
      for (const l of ls)
        expect(l.url).toMatch(
          /^https:\/\/www\.(amildental\.com\.br|endeavourgroup\.com\.au)\//,
        );
    }
  });
});

describe("Layout edits without an AI key", () => {
  const email = {
    subject: "Hello",
    preheader: "",
    blocks: [
      { type: "heading" as const, text: "Hi", url: "" },
      {
        type: "text" as const,
        text: "Accredited dentists across Brazil. X-rays in all plans. Support any time of day.",
        url: "",
      },
      {
        type: "button" as const,
        text: "Go",
        url: "https://www.amildental.com.br/individual-e-familiar/indfamcorretorb2c",
      },
    ],
  };
  it("adds a 2-column module with the pages the request names, before the button", () => {
    const r = ruleModuleEdit(
      email,
      "Add a 2-column module linking member benefits and payment options",
      clientLinks(amil),
    )!;
    const cols = r.email.blocks[2]!;
    expect(cols.type).toBe("columns");
    expect([cols.url, cols.url2].sort()).toEqual([
      "https://www.amildental.com.br/beneficios-dental",
      "https://www.amildental.com.br/formasdepagamento",
    ]);
    expect(r.email.blocks[3]!.type).toBe("button");
  });
  it("turns the main paragraph into bullets, and ignores other requests", () => {
    const r = ruleModuleEdit(
      email,
      "Turn the main points into a bullet list",
      clientLinks(amil),
    )!;
    expect(r.email.blocks[1]).toMatchObject({ type: "bullets" });
    expect(r.email.blocks[1]!.text.split("\n")).toHaveLength(3);
    expect(
      ruleModuleEdit(email, "Make the tone friendlier", clientLinks(amil)),
    ).toBeNull();
  });
});

describe("Client sample data", () => {
  const raw = (app: string) =>
    JSON.parse(readFileSync(`examples/${app}.json`, "utf8")) as any[];
  it("speaks the client's business and keeps every number", () => {
    const before = raw("eloqua");
    const dm = clientExample(before, endeavour, "AUD");
    expect(dm.find((r) => r.id === "C-105")!.name).toBe(
      "Sustainability report launch (synthetic)",
    );
    expect(JSON.stringify(dm)).not.toMatch(/tents|example\.test\/news|Dan Murphy|danmurphys/);
    expect(
      dm.filter((r) => r.type === "opportunity" && r.currency === "AUD").length,
    ).toBe(22);
    const nums = (x: any[]) =>
      JSON.stringify(
        x.map((r) => Object.values(r).filter((v) => typeof v === "number")),
      );
    expect(nums(dm)).toBe(nums(before));
    const am = clientExample(raw("infinity"), amil, "BRL");
    expect(
      am.some(
        (r) =>
          r.page ===
          "/plano-odontologico/dental-bronze-doc-pf/970682_DENTALAPI",
      ),
    ).toBe(true);
    expect(
      clientExample(raw("unity"), amil, "BRL")
        .filter((r) => r.type === "profile" && r.country)
        .every((r) => r.country === "BR"),
    ).toBe(true);
    // Other clients keep the general example.
    expect(clientExample(before, {}, "USD")).toEqual(before);
  });
});

describe("Responsys inside the platform", () => {
  it("hides only the embedded top bar and hands its tabs to the platform", async () => {
    const g = await import("../server/responsys-gateway");
    expect(g.EMBED_CSS).toContain("html.platform-embedded body header.sticky");
    const js = g.embedScript("http://localhost:3006");
    expect(js).toContain("classList.add('platform-embedded')");
    expect(js).toContain("tell('tabs'");
    // The class is added only inside a frame: opened in its own tab, Responsys keeps its bar.
    expect(js.indexOf("if(window.top===window)return;")).toBeLessThan(
      js.indexOf("platform-embedded"),
    );
  });
});

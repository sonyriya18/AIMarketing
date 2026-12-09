// Guided AI Simulator planners: one purpose per app.
//   Eloqua   – Pipeline planner: what a campaign or nurture can add in leads, MQLs, opportunities
//              and pipeline, and which change moves it most.
//   Unity    – Reach planner: how many people in an audience can really be reached, what blocks
//              the rest, and what each fix adds.
//   Infinity – Conversion planner: what a website journey fix is worth, and how long an A/B test
//              needs to prove it.
// The same functions run on screen (live preview) and on the server (saved scenario), so the
// saved numbers are exactly the ones shown. Every result is a hypothetical planning number.

export type PlanApp = "eloqua" | "unity" | "infinity";
export type PlanUnit = "count" | "percent" | "money" | "days";

export interface PlanInput {
  key: string;
  label: string;
  unit: PlanUnit;
  /** Report metric that prefills it ("measured"); empty = the user's own number. */
  metric?: string;
  optional?: boolean;
  help: string;
}
export interface PlanLever {
  id: string;
  label: string;
  /** Which base number the lever moves. */
  target: string;
  /** Expected change in % (relative uplift; for Unity, the share of blocked people fixed). */
  expected: number;
  help: string;
  /** What to do in the Oracle app to make it happen. */
  action: string;
}
export interface PlanGoal {
  id: string;
  label: string;
  hint: string;
  /** Levers switched on when this goal is chosen. */
  levers: string[];
}
export interface PlanRow {
  key: string;
  label: string;
  unit: PlanUnit;
  now: number | null;
  plan: number | null;
}
export interface PlanSpec {
  app: PlanApp;
  formulaVersion: string;
  title: string;
  purpose: string;
  when: string[];
  example: string;
  formula: string;
  goals: PlanGoal[];
  inputs: PlanInput[];
  levers: PlanLever[];
  /** Row whose gain is the headline, and the row a numeric target is compared with. */
  headline: string;
  targetRow: string;
  targetLabel: string;
  compute: (base: Record<string, number | null>, up: Record<string, number>) => PlanRow[];
}

const pct = (v: number | null | undefined) => (v == null ? null : v / 100);
const lift = (v: number | null, u = 0, cap = 100) =>
  v == null ? null : Math.min(cap, v * (1 + u / 100));
const mul = (...xs: (number | null)[]) =>
  xs.some((x) => x == null) ? null : xs.reduce<number>((a, b) => a * (b as number), 1);

export const ELOQUA_PLAN: PlanSpec = {
  app: "eloqua",
  formulaVersion: "eloqua-pipeline-plan-v1",
  title: "Pipeline planner",
  purpose:
    "Plan what an Eloqua campaign or nurture can add to the sales pipeline: leads, MQLs, opportunities and pipeline value, starting from your measured funnel. It shows which change moves the result most, and the Eloqua steps to make it happen.",
  when: [
    "Before a campaign: how many opportunities can this send realistically create?",
    "When sales asks for more pipeline: which lever (emails, forms, nurture, follow-up) is worth working on first?",
    "To agree a target: how far is the plan from the pipeline the team needs?",
  ],
  example:
    "For example: 97,000 delivered emails at 4.1% clicks and 30% click-to-form give about 1,180 leads. A shorter form (+20%) adds about 240 leads; the plan then shows how many of them become MQLs, opportunities and pipeline.",
  formula:
    "Clickers = delivered × click rate; leads = clickers × click-to-form; MQLs = leads × lead-to-MQL; opportunities = MQLs × MQL-to-opportunity (lead-to-opportunity ÷ lead-to-MQL); wins = opportunities × win rate; pipeline = opportunities × average deal; each lever raises its rate by the stated relative %.",
  goals: [
    { id: "pipeline", label: "Grow pipeline from a campaign", hint: "More opportunities from the same send.", levers: ["subject", "form", "sla"] },
    { id: "nurture", label: "Improve a nurture program", hint: "Turn more leads into MQLs and opportunities.", levers: ["nurture", "sla", "enable"] },
    { id: "reach", label: "Reach more of the database", hint: "Email more consented contacts, keep quality.", levers: ["volume", "subject"] },
  ],
  inputs: [
    { key: "delivered", label: "Delivered emails", unit: "count", metric: "delivered", help: "Emails that reached the inbox in this snapshot." },
    { key: "clickRate", label: "Unique click rate (%)", unit: "percent", metric: "unique_click_rate", help: "Share of delivered emails with at least one click." },
    { key: "clickToForm", label: "Click-to-form rate (%)", unit: "percent", metric: "click_to_form", help: "Share of clickers who submitted a form (became a lead)." },
    { key: "leadToMql", label: "Lead-to-MQL rate (%)", unit: "percent", metric: "lead_to_mql", help: "Share of leads that reached the MQL score threshold." },
    { key: "leadToOpp", label: "Lead-to-opportunity rate (%)", unit: "percent", metric: "lead_to_opportunity", help: "Share of leads that became a CRM opportunity (closed-loop)." },
    { key: "winRate", label: "Win rate (%)", unit: "percent", metric: "win_rate", help: "Share of closed opportunities that were won." },
    { key: "avgDeal", label: "Average deal value", unit: "money", metric: "avg_won_deal", optional: true, help: "Your average won deal. Leave empty to plan in counts only." },
  ],
  levers: [
    { id: "subject", label: "Sharper subject lines and personalisation", target: "clickRate", expected: 15, help: "Raises the click rate.", action: "A/B test two subject lines with a test send, and personalise with contact field merges (first name, company) in the Email Editor." },
    { id: "form", label: "Shorter forms (progressive profiling)", target: "clickToForm", expected: 20, help: "More clickers finish the form.", action: "Cut the landing-page form to 3–4 fields and turn on progressive profiling in Eloqua Forms." },
    { id: "nurture", label: "Nurture for leads that are not MQL yet", target: "leadToMql", expected: 15, help: "More leads reach the MQL score.", action: "Build a 3–4 email nurture in Campaign Canvas for leads below the MQL score (Builder tab → Nurture program)." },
    { id: "sla", label: "Faster sales follow-up on MQLs", target: "leadToOpp", expected: 10, help: "More MQLs become opportunities (MQL-to-opportunity rate).", action: "Agree a 24-hour follow-up rule for MQLs with sales and send stalled MQLs back to nurture through the lead scoring model." },
    { id: "enable", label: "Late-stage content for sales", target: "winRate", expected: 5, help: "More opportunities are won.", action: "Add case studies and proof points to the late-stage nurture and share the closed-loop report with sales." },
    { id: "volume", label: "Email more consented contacts", target: "delivered", expected: 10, help: "More people get the email.", action: "Add consented contacts from recent forms and events to the segment; watch the unsubscribe rate." },
  ],
  headline: "opportunities",
  targetRow: "opportunities",
  targetLabel: "Target opportunities (optional)",
  compute(b, u) {
    const row = (key: string, label: string, unit: PlanUnit, now: number | null, plan: number | null): PlanRow => ({ key, label, unit, now, plan });
    // Opportunities come from MQLs (MQL-to-opportunity = lead-to-opportunity ÷ lead-to-MQL), so
    // a nurture that makes more MQLs also adds opportunities.
    const mqlToOpp = b.leadToOpp != null && b.leadToMql ? Math.min(100, (b.leadToOpp / b.leadToMql) * 100) : null;
    const at = (x: Record<string, number | null>, oppUp = 0) => {
      const clickers = mul(x.delivered, pct(x.clickRate));
      const leads = mul(clickers, pct(x.clickToForm));
      const mqls = mul(leads, pct(x.leadToMql));
      const opps = mqlToOpp != null ? mul(mqls, pct(lift(mqlToOpp, oppUp))) : mul(leads, pct(lift(x.leadToOpp, oppUp)));
      const wins = mul(opps, pct(x.winRate));
      return { clickers, leads, mqls, opps, wins, pipeline: mul(opps, x.avgDeal), revenue: mul(wins, x.avgDeal) };
    };
    const now = at(b);
    const p = at({
      ...b,
      delivered: b.delivered == null ? null : b.delivered * (1 + (u.delivered || 0) / 100),
      clickRate: lift(b.clickRate, u.clickRate),
      clickToForm: lift(b.clickToForm, u.clickToForm),
      leadToMql: lift(b.leadToMql, u.leadToMql),
      winRate: lift(b.winRate, u.winRate),
    }, u.leadToOpp || 0);
    return [
      row("clickers", "Clickers", "count", now.clickers, p.clickers),
      row("leads", "Leads (form submitters)", "count", now.leads, p.leads),
      row("mqls", "MQLs", "count", now.mqls, p.mqls),
      row("opportunities", "Opportunities", "count", now.opps, p.opps),
      row("wins", "Won deals", "count", now.wins, p.wins),
      ...(b.avgDeal != null
        ? [row("pipeline", "Pipeline value", "money", now.pipeline, p.pipeline), row("revenue", "Won revenue", "money", now.revenue, p.revenue)]
        : []),
    ];
  },
};

export const UNITY_PLAN: PlanSpec = {
  app: "unity",
  formulaVersion: "unity-reach-plan-v1",
  title: "Reach planner",
  purpose:
    "Plan how many people in a Unity audience a campaign can really reach. It splits the audience into ready, blocked by missing fields, blocked by consent, or both, and shows how many more become reachable with each fix. Add a response rate to see what that reach is worth.",
  when: [
    "Before activating an audience to Responsys, Eloqua or ads: how many people will actually get the message?",
    "To choose the first data fix: completing fields or re-confirming consent?",
    "To explain to the business why the audience count and the send count differ.",
  ],
  example:
    "For example: of 30 people in the newsletter audience, 12 are ready. Completing half the missing fields and confirming consent for a quarter of the rest makes about 18 reachable.",
  formula:
    "Reachable after = ready + field-only × f + consent-only × c + both × f × c, where f is the share of missing fields completed and c the share of consent confirmed. Responses = reachable × response rate; value = responses × value per response.",
  goals: [
    { id: "launch", label: "Launch a campaign to this audience", hint: "See who can get it today.", levers: [] },
    { id: "fix", label: "Fix data so more people can be reached", hint: "Fields and consent.", levers: ["fields", "consent"] },
    { id: "consent", label: "Run a re-permission (consent) campaign", hint: "Only verified consent counts.", levers: ["consent"] },
  ],
  inputs: [
    { key: "ready", label: "Ready to reach now", unit: "count", metric: "ready_members", help: "People with every required field and verified consent." },
    { key: "fieldOnly", label: "Blocked only by missing fields", unit: "count", metric: "blocked_field_only", help: "Consent is fine; a required field (e.g. email, country) is empty." },
    { key: "consentOnly", label: "Blocked only by consent", unit: "count", metric: "blocked_consent_only", help: "Fields are fine; consent is missing, denied or expired." },
    { key: "both", label: "Blocked by both", unit: "count", metric: "blocked_both", help: "Missing a field and consent." },
    { key: "responseRate", label: "Expected response rate (%)", unit: "percent", optional: true, help: "Your assumption, e.g. the click or purchase rate of a similar campaign." },
    { key: "valuePerResponse", label: "Value per response", unit: "money", optional: true, help: "Your assumption, e.g. average order value." },
  ],
  levers: [
    { id: "fields", label: "Complete missing required fields", target: "fields", expected: 50, help: "Share of the field gaps you expect to fill.", action: "Make the destination's required fields mandatory in web and store forms, and fill gaps from CRM records before the next export." },
    { id: "consent", label: "Re-confirm consent (preference centre email)", target: "consent", expected: 25, help: "Share of people without consent who say yes.", action: "Send a preference-centre email through Responsys or Eloqua to people with unknown consent. Count only confirmed yeses: assumed consent is not consent." },
  ],
  headline: "reachable",
  targetRow: "reachable",
  targetLabel: "Target reachable people (optional)",
  compute(b, u) {
    const f = Math.min(100, u.fields || 0) / 100,
      c = Math.min(100, u.consent || 0) / 100;
    const total = mul(1, b.ready) == null ? null : (b.ready || 0) + (b.fieldOnly || 0) + (b.consentOnly || 0) + (b.both || 0);
    const now = b.ready;
    const plan = b.ready == null ? null : b.ready + (b.fieldOnly || 0) * f + (b.consentOnly || 0) * c + (b.both || 0) * f * c;
    const rows: PlanRow[] = [
      { key: "reachable", label: "Reachable people", unit: "count", now, plan: plan == null ? null : Math.floor(plan) },
      { key: "share", label: "Share of the audience reachable (%)", unit: "percent", now: total ? ((now || 0) / total) * 100 : null, plan: total && plan != null ? (Math.floor(plan) / total) * 100 : null },
      { key: "fieldOnly", label: "Still blocked by fields", unit: "count", now: b.fieldOnly, plan: b.fieldOnly == null ? null : Math.ceil(b.fieldOnly * (1 - f)) },
      { key: "consentOnly", label: "Still blocked by consent", unit: "count", now: b.consentOnly, plan: b.consentOnly == null ? null : Math.ceil(b.consentOnly * (1 - c)) },
    ];
    if (b.responseRate != null) {
      const r = (x: number | null) => mul(x, pct(b.responseRate));
      rows.push({ key: "responses", label: "Responses", unit: "count", now: r(now), plan: r(plan) });
      if (b.valuePerResponse != null)
        rows.push({ key: "value", label: "Value of responses", unit: "money", now: mul(r(now), b.valuePerResponse), plan: mul(r(plan), b.valuePerResponse) });
    }
    return rows;
  },
};

export const INFINITY_PLAN: PlanSpec = {
  app: "infinity",
  formulaVersion: "infinity-conversion-plan-v1",
  title: "Conversion planner",
  purpose:
    "Plan what a website or journey change is worth. Starting from measured sessions and conversion rate, it shows extra conversions and value for each fix, and how many visitors and days an A/B test needs before you can trust the result.",
  when: [
    "Before asking for a website change: what is fixing the drop-off step worth?",
    "To prioritise the backlog: speed, call to action, personalisation or more traffic?",
    "To plan an A/B test in Infinity: how long must it run?",
  ],
  example:
    "For example: 17,400 sessions at 3.1% conversion give about 540 conversions. Fixing the biggest drop-off (+10%) and a clearer call to action (+5%) add about 85 conversions. The A/B test to prove it needs about 22,000 sessions per version.",
  formula:
    "Conversions = sessions × conversion rate; each fix raises the conversion rate by its relative %, more traffic raises sessions; value = conversions × value per conversion. Test size: two-sided test of two proportions, 5% significance, 80% power.",
  goals: [
    { id: "dropoff", label: "Fix where people drop off", hint: "The step that loses most visitors.", levers: ["dropoff", "cta"] },
    { id: "experience", label: "Improve the page experience", hint: "Speed and clarity.", levers: ["speed", "cta"] },
    { id: "grow", label: "Grow conversions with traffic and personalisation", hint: "More and better visitors.", levers: ["traffic", "personal"] },
  ],
  inputs: [
    { key: "sessions", label: "Sessions in this snapshot", unit: "count", metric: "report_sessions", help: "Visits in the snapshot period (from the Infinity report; event sessions if there is no report)." },
    { key: "conversionRate", label: "Session conversion rate (%)", unit: "percent", metric: "report_conversion_rate", help: "Share of sessions with the conversion event." },
    { key: "days", label: "Days in the snapshot", unit: "days", help: "Used to show results per 30 days and the test length." },
    { key: "valuePerConversion", label: "Value per conversion", unit: "money", optional: true, help: "Your number, e.g. average order or lead value." },
  ],
  levers: [
    { id: "dropoff", label: "Fix the step with the biggest drop-off", target: "conversionRate", expected: 10, help: "More visitors pass the weakest step.", action: "Open Analyze → the journey, find the step with the biggest drop, and test a simpler version of that page in Infinity." },
    { id: "speed", label: "Faster pages, especially on mobile", target: "conversionRate", expected: 5, help: "Fewer people leave while the page loads.", action: "Check the slowest pages in the Infinity page report and compress images and scripts on them." },
    { id: "cta", label: "Clearer call to action and trust signals", target: "conversionRate", expected: 5, help: "More visitors click the main button.", action: "Make one main button per page, repeat it at the end, and add reviews or guarantees next to it." },
    { id: "personal", label: "Personalise for returning visitors", target: "conversionRate", expected: 5, help: "Content matched to the visitor.", action: "Use a Unity audience (e.g. viewed a product, did not buy) to show a matching banner or offer." },
    { id: "traffic", label: "More traffic from campaigns", target: "sessions", expected: 10, help: "More sessions from email and ads.", action: "Link Responsys and Eloqua emails to the journey's first page with tracked links (UTM tags) so Infinity can measure them." },
  ],
  headline: "conversions",
  targetRow: "conversions",
  targetLabel: "Target conversions (optional)",
  compute(b, u) {
    const sessions = b.sessions == null ? null : b.sessions * (1 + (u.sessions || 0) / 100);
    const rate = lift(b.conversionRate, u.conversionRate);
    const now = mul(b.sessions, pct(b.conversionRate)),
      plan = mul(sessions, pct(rate));
    const per30 = (x: number | null) => (x == null || !b.days ? null : (x / b.days) * 30);
    const rows: PlanRow[] = [
      { key: "sessions", label: "Sessions", unit: "count", now: b.sessions, plan: sessions },
      { key: "rate", label: "Conversion rate (%)", unit: "percent", now: b.conversionRate, plan: rate },
      { key: "conversions", label: "Conversions", unit: "count", now, plan },
    ];
    if (b.days) rows.push({ key: "per30", label: "Conversions per 30 days", unit: "count", now: per30(now), plan: per30(plan) });
    if (b.valuePerConversion != null)
      rows.push({ key: "value", label: "Value", unit: "money", now: mul(now, b.valuePerConversion), plan: mul(plan, b.valuePerConversion) });
    return rows;
  },
};

export const PLANS: Record<PlanApp, PlanSpec> = { eloqua: ELOQUA_PLAN, unity: UNITY_PLAN, infinity: INFINITY_PLAN };

/** Lever changes per target, combined (relative uplifts multiply; Unity shares take the largest). */
export function upliftFor(spec: PlanSpec, chosen: Record<string, number>, factor = 1): Record<string, number> {
  const up: Record<string, number> = {};
  for (const l of spec.levers) {
    const v = chosen[l.id];
    if (v == null || !Number.isFinite(v)) continue;
    const x = v * factor;
    if (spec.app === "unity") up[l.target] = Math.max(up[l.target] || 0, Math.min(100, x));
    else up[l.target] = ((1 + (up[l.target] || 0) / 100) * (1 + x / 100) - 1) * 100;
  }
  return up;
}

/** Per-arm sample size, two-sided test of two proportions (5% significance, 80% power). */
export function testSizePerArm(baselinePct: number, newPct: number): number | null {
  const p1 = baselinePct / 100,
    p2 = newPct / 100;
  if (!(p1 > 0 && p1 < 1 && p2 > 0 && p2 < 1) || p1 === p2) return null;
  const za = 1.959963984540054,
    zb = 0.8416212335729143,
    pbar = (p1 + p2) / 2;
  return Math.ceil(
    (za * Math.sqrt(2 * pbar * (1 - pbar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2,
  );
}

/** Server-side plan result from the flat inputs the screen saves (base_*, lever_*, factor). */
export function planScenario(app: PlanApp, input: Record<string, unknown>) {
  const spec = PLANS[app];
  const num = (v: unknown) => (v === "" || v == null ? null : Number(v));
  const base: Record<string, number | null> = {};
  for (const f of spec.inputs) {
    const v = num(input["base_" + f.key]);
    if (v != null && (!Number.isFinite(v) || v < 0 || (f.unit === "percent" && v > 100)))
      throw Error(`Enter a valid ${f.label}`);
    if (v == null && !f.optional && f.unit !== "days") throw Error(`${f.label} is needed`);
    base[f.key] = v;
  }
  const chosen: Record<string, number> = {};
  for (const l of spec.levers) {
    const v = num(input["lever_" + l.id]);
    if (v == null) continue;
    if (!Number.isFinite(v) || v < -100 || v > 500) throw Error(`Enter a valid change for ${l.label}`);
    chosen[l.id] = v;
  }
  const rows = spec.compute(base, upliftFor(spec, chosen));
  return { spec, base, chosen, rows };
}

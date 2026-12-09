// Rule-based Audience Builder: turns a plain request ("Customers with email consent in New South
// Wales") into typed conditions over the profile fields this tenant actually has. Used for the
// audience cards and ideas, and whenever AI is off or cannot produce a valid definition. Each
// condition comes with a sentence saying why it is there; anything the data cannot express is
// reported instead of guessed.
import type { RecordData } from "../../shared/catalog";
import { present, text } from "./common";
import type { Condition, Definition, FieldKind } from "./unity";

const DAY = 86_400_000;
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const STATE_NAMES: Record<string, string> = {
  "new south wales": "NSW",
  victoria: "VIC",
  queensland: "QLD",
  "western australia": "WA",
  "south australia": "SA",
  tasmania: "TAS",
  "rio de janeiro state": "RJ",
  "minas gerais": "MG",
  parana: "PR",
};
const COUNTRY_NAMES: Record<string, string> = {
  australia: "AU",
  "new zealand": "NZ",
  brazil: "BR",
  brasil: "BR",
  "united states": "US",
  usa: "US",
  "united kingdom": "GB",
  uk: "GB",
  india: "IN",
  canada: "CA",
  singapore: "SG",
};

/** Common values per text field (most frequent first), for value hints in the builder. */
export function fieldExamples(
  profiles: RecordData[],
  fields: Record<string, FieldKind>,
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [f, kind] of Object.entries(fields)) {
    if (kind !== "text" || ["email", "masterId", "firstName", "phone"].includes(f)) continue;
    const n = new Map<string, number>();
    for (const p of profiles) {
      const v = text(p[f]);
      if (v) n.set(v, (n.get(v) || 0) + 1);
    }
    if (n.size > 0 && n.size <= 40)
      out[f] = [...n].sort((a, b) => b[1] - a[1]).map(([v]) => v).slice(0, 8);
  }
  return out;
}

export interface RuleAudience {
  definition: Definition;
  assumptions: string[];
  unsupported: string[];
}

export function ruleAudience(
  request: string,
  fields: Record<string, FieldKind>,
  profiles: RecordData[],
): RuleAudience | null {
  const q = fold(request);
  const conds: Condition[] = [];
  const why: string[] = [];
  const missing: string[] = [];
  const has = (f: string) => f in fields;
  const values = (f: string) => fieldExamples(profiles, { [f]: "text" })[f] || [];
  const add = (c: Condition, reason: string) => {
    if (conds.some((x) => x.field === c.field && x.operator === c.operator)) return;
    conds.push(c);
    why.push(reason);
  };
  // Newest date in the snapshot: "last 30 days" counts back from the data, not from today.
  let ref = 0;
  for (const p of profiles)
    for (const f of Object.keys(fields))
      if (fields[f] === "date" && present(p[f])) ref = Math.max(ref, Date.parse(text(p[f])) || 0);
  if (!ref) ref = Date.now();
  const refDay = new Date(ref).toISOString().slice(0, 10);
  const back = (n: number, unit: string) =>
    new Date(ref - n * (unit.startsWith("month") ? 30 : unit.startsWith("week") ? 7 : unit.startsWith("year") ? 365 : 1) * DAY)
      .toISOString()
      .slice(0, 10);
  const windowAfter = (re: RegExp) => {
    const m = q.match(re);
    return m ? { n: Number(m[1]), unit: m[2]!, label: `${m[1]} ${m[2]}` } : null;
  };
  const counted = `counted back from the newest date in this snapshot (${refDay})`;

  // Consent and contact points.
  const sms = /\bsms\b|text message/.test(q);
  const consent = /consent|newsletter|subscri|opted.?in/.test(q);
  if (sms) {
    if (has("phone")) add({ field: "phone", operator: "is_present" }, "phone is present: SMS needs a mobile number.");
    if (has("smsConsent")) add({ field: "smsConsent", operator: "equals", value: "granted" }, "smsConsent equals granted: only people who agreed to SMS marketing.");
    else missing.push("SMS consent (no smsConsent field in this data)");
  }
  if (consent && (!sms || /email/.test(q))) {
    if (has("emailConsent")) add({ field: "emailConsent", operator: "equals", value: "granted" }, "emailConsent equals granted: only people who agreed to email marketing.");
    else missing.push("email consent (no emailConsent field in this data)");
  }
  if (/email address|with an email\b|have an email|(?:^|\s)email(?:able)?\s+(?:audience|contacts)/.test(q) || (consent && !sms))
    if (has("email")) add({ field: "email", operator: "is_present" }, "email is present: you can only email people with an address.");

  // Place: city, then state, then country, using values that exist in the data.
  for (const f of ["city", "state", "country"]) {
    if (!has(f)) continue;
    const vals = values(f);
    const hit = vals.filter((v) =>
      v.length <= 3 ? new RegExp(`\\b${v}\\b`).test(request) : q.includes(fold(v)),
    );
    const names = f === "state" ? STATE_NAMES : f === "country" ? COUNTRY_NAMES : {};
    for (const [name, code] of Object.entries(names))
      if (new RegExp(`\\b${name}\\b`).test(q) && vals.includes(code) && !hit.includes(code)) hit.push(code);
    if (!hit.length) continue;
    // The most specific place wins: a city named in the request (São Paulo) beats its state.
    add(
      hit.length === 1
        ? { field: f, operator: "equals", value: hit[0]! }
        : { field: f, operator: "in", value: hit },
      `${f} ${hit.length === 1 ? "equals " + hit[0] : "is one of " + hit.join(", ")}: the place named in the request.`,
    );
    break;
  }

  // Customer status.
  const status = values("customerStatus");
  const pick = (re: RegExp) => status.find((v) => re.test(fold(v)));
  const statusCond = (re: RegExp, label: string) => {
    if (!has("customerStatus")) return missing.push(`${label} (no customerStatus field in this data)`);
    const v = pick(re);
    if (v) add({ field: "customerStatus", operator: "equals", value: v }, `customerStatus equals ${v}: ${label}.`);
    else missing.push(`${label} (no such status value in this data)`);
  };
  const notCustomer = /not (?:yet )?(?:current |existing )?(?:customers?|members?)|have not enrolled|not enrolled|non-?members?/.test(q);
  if (/\bprospects?\b|\benquirers?\b|\bleads?\b/.test(q) || notCustomer) statusCond(/prospect/, "people who have not bought or joined yet");
  else if (/\blapsed\b|\bformer\b|\binactive\b|re-?engage/.test(q)) statusCond(/lapsed|former/, "people who used to be customers or members");
  else if (/\b(?:current|existing|active)\b[^,.]*\b(?:customers?|members?|policyholders?)\b|^(?:members?|policyholders?)\b|\bmembers? (?:whose|with|who)\b/.test(q))
    statusCond(/^(?:customer|member)$|^active/, "current customers or members");

  // Age (alcohol marketing).
  if (/aged? 18|18\+|18 or over|over 18|age.?verified/.test(q)) {
    if (has("ageVerified")) add({ field: "ageVerified", operator: "equals", value: "yes" }, "ageVerified equals yes: alcohol marketing goes only to people verified as 18 or over.");
    else missing.push("age check (no ageVerified field in this data)");
  }

  // Website pages viewed.
  const viewed = q.match(/(?:viewed|visited|looked at|browsed)\s+(.{0,80}?)(?:pages?|articles?|plans?)\b/);
  if (viewed) {
    const what = viewed[0];
    const type = /news|article/.test(what) ? "news" : /brand/.test(what) ? "brand" : /plan/.test(what) ? "plan" : /product|categor/.test(what) ? "product" : /offer|sale/.test(what) ? "offer" : "page";
    if (has("lastPageType") && values("lastPageType").includes(type))
      add({ field: "lastPageType", operator: "equals", value: type }, `lastPageType equals ${type}: the kind of website page the request names.`);
    else missing.push(`viewed ${type} pages (not in this data)`);
    const w = windowAfter(/(?:viewed|visited|looked at|browsed)[\s\S]{0,120}?(?:last|past) (\d+) (days?|weeks?|months?)/);
    if (w && has("lastVisitAt"))
      add({ field: "lastVisitAt", operator: "after", value: back(w.n, w.unit) }, `lastVisitAt after ${back(w.n, w.unit)}: visited in the last ${w.label}, ${counted}.`);
  }

  // Offer or sale email clicks.
  if (/clicked [^,]*(?:offer|sale|promotion)/.test(q)) {
    const w = windowAfter(/clicked[^,]*?(?:last|past) (\d+) (days?|weeks?|months?)/) || { n: 90, unit: "days", label: "90 days" };
    if (has("lastOfferClickAt"))
      add({ field: "lastOfferClickAt", operator: "after", value: back(w.n, w.unit) }, `lastOfferClickAt after ${back(w.n, w.unit)}: clicked an offer email in the last ${w.label}, ${counted}.`);
    else missing.push("offer email clicks (no lastOfferClickAt field in this data)");
  }

  // Purchases.
  const notBought = q.match(/(?:have not|has not|did not|didn't|haven't|not) (?:purchased|ordered|bought|purchase|order|buy)(?:[^,]*?(?:in|for) (?:the )?(?:last |past )?(\d+) (days?|weeks?|months?|years?))?/);
  const bought = !notBought && q.match(/(?:ordered|purchased|bought)[^,]*?(?:last|past) (\d+) (days?|weeks?|months?)/);
  if ((notBought || bought) && !has("lastPurchaseAt")) missing.push("purchases (no lastPurchaseAt field in this data)");
  else if (notBought?.[1])
    add({ field: "lastPurchaseAt", operator: "before", value: back(Number(notBought[1]), notBought[2]!) }, `lastPurchaseAt before ${back(Number(notBought[1]), notBought[2]!)}: no purchase in the last ${notBought[1]} ${notBought[2]}, ${counted}.`);
  else if (notBought)
    add({ field: "lastPurchaseAt", operator: "is_missing" }, "lastPurchaseAt is missing: no purchase on record.");
  else if (bought)
    add({ field: "lastPurchaseAt", operator: "after", value: back(Number(bought[1]), bought[2]!) }, `lastPurchaseAt after ${back(Number(bought[1]), bought[2]!)}: bought in the last ${bought[1]} ${bought[2]}, ${counted}.`);

  // New customers or members.
  const started = windowAfter(/(?:started|joined|signed up|enrolled|became)[^,]*?(?:last|past) (\d+) (days?|weeks?|months?)/);
  if (started) {
    if (has("customerSince"))
      add({ field: "customerSince", operator: "after", value: back(started.n, started.unit) }, `customerSince after ${back(started.n, started.unit)}: joined in the last ${started.label}, ${counted}.`);
    else missing.push("start date (no customerSince field in this data)");
  }

  if (/partial export/.test(q)) missing.push("partial export: the count covers only the records in this snapshot");
  if (!conds.length) return null;
  return { definition: { match: "all", conditions: conds }, assumptions: why, unsupported: missing };
}

// Opens Responsys like the other three applications: no separate sign-in and no first-run setup
// screens. When a person signs in to Responsys through the platform (single sign-on), the platform
// prepares Responsys through its own public API with the company's service identity (signed in by
// the platform, owner of the company's workspace) and the person's own session:
//   1. the company's Responsys workspace (created once, named after the company, then reused);
//   2. every company member with Responsys access, added with the matching role, so nobody has
//      to open Responsys first for colleagues to get in;
//   3. the company's business account in Responsys (created once from the company's branding);
//   4. the person's session opens that workspace and the browser lands on the account's Summary.
// No Responsys code or data is changed outside its API. Every step is best-effort: if one fails,
// Responsys simply shows its own screen for that step.
import { loadCatalog } from "./routes-catalog";
import { pickProducts, snap, type Catalog, type ProductSnap } from "../shared/products";
import http from "node:http";
import type { Database } from "./db";
import type { Config } from "./config";
import { hash } from "./security";
import { issueServiceCode } from "./sso";
import type { Brand } from "../shared/clients";

type Call = (
  method: string,
  path: string,
  body?: unknown,
) => Promise<{ status: number; data: any }>;

/** Responsys roles for platform roles (platform administrator = Responsys owner). */
export const RESPONSYS_ROLE: Record<string, string> = {
  owner: "owner",
  analyst: "analyst",
  viewer: "viewer",
};

/** Who and which company a single sign-on code was issued for (read before Responsys redeems it). */
export async function peekSsoCode(db: Database, code: string) {
  const { rows } = await db.query(
    "SELECT value FROM sso_codes WHERE code_hash=$1 AND expires_at>now()",
    [hash(code)],
  );
  const v = rows[0]?.value;
  // The platform's own service sign-in never goes through the browser gateway.
  return v && typeof v === "object" && !v.service
    ? {
        userId: String(v.userId),
        email: String(v.email),
        workspaceId: String(v.workspaceId),
      }
    : null;
}

/** "name=value; name2=value2" from a response's Set-Cookie headers. */
export function cookieHeader(setCookie: string[] | undefined) {
  return (setCookie || [])
    .map((c) => c.split(";")[0].trim())
    .filter((c) => /^[^=\s]+=/.test(c))
    .join("; ");
}

function caller(cfg: Config, cookie: string): Call {
  let csrf = "";
  return (method, path, body) =>
    new Promise((resolve, reject) => {
      const payload =
        body === undefined ? undefined : Buffer.from(JSON.stringify(body));
      const req = http.request(
        {
          host: "127.0.0.1",
          port: cfg.responsysInternalPort,
          method,
          path: "/api/v1" + path,
          headers: {
            host: cfg.responsysHost,
            cookie,
            accept: "application/json",
            ...(payload
              ? {
                  "content-type": "application/json",
                  "content-length": payload.length,
                }
              : {}),
            ...(csrf ? { "x-csrf-token": csrf } : {}),
          },
          timeout: 8000,
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on("data", (c) => chunks.push(c));
          res.on("end", () => {
            let data: any = null;
            try {
              data =
                JSON.parse(Buffer.concat(chunks).toString("utf8"))?.data ??
                null;
            } catch {
              data = null;
            }
            if (path === "/session" && data?.csrfToken) csrf = data.csrfToken;
            resolve({ status: res.statusCode || 0, data });
          });
        },
      );
      req.on("timeout", () =>
        req.destroy(new Error("Responsys did not answer in time")),
      );
      req.on("error", reject);
      if (payload) req.write(payload);
      req.end();
    });
}

export interface LinkResult {
  workspace?: string;
  account?: string;
  added: string[];
  note?: string;
}

/** A raw GET to Responsys's internal port; returns status, Location and the cookies it set. */
function rawGet(cfg: Config, path: string, cookie = "") {
  return new Promise<{ status: number; location?: string; cookie: string }>(
    (resolve, reject) => {
      const req = http.request(
        {
          host: "127.0.0.1",
          port: cfg.responsysInternalPort,
          method: "GET",
          path,
          headers: {
            host: cfg.responsysHost,
            accept: "text/html",
            ...(cookie ? { cookie } : {}),
          },
          timeout: 15000,
        },
        (res) => {
          res.resume();
          resolve({
            status: res.statusCode || 0,
            location: res.headers.location,
            cookie: cookieHeader(res.headers["set-cookie"]),
          });
        },
      );
      req.on("timeout", () =>
        req.destroy(new Error("Responsys did not answer in time")),
      );
      req.on("error", reject);
      req.end();
    },
  );
}

export interface ServiceSession {
  call: Call;
  email: string;
}
const serviceCache = new Map<string, { at: number; session: ServiceSession }>();
/**
 * Signs the platform's service identity for this company in to Responsys (server to server, never
 * through a browser) and returns a caller acting as it. Cached for half an hour per company.
 */
export async function serviceSession(
  db: Database,
  cfg: Config,
  workspaceId: string,
): Promise<ServiceSession> {
  const hit = serviceCache.get(workspaceId);
  if (hit && Date.now() - hit.at < 30 * 60 * 1000) return hit.session;
  const start = await rawGet(cfg, "/api/v1/auth/oidc/login?returnTo=%2F");
  if (start.status < 300 || start.status >= 400 || !start.location)
    throw Error("Responsys did not start a sign-in");
  const { callback, email } = await issueServiceCode(
    db,
    cfg,
    workspaceId,
    start.location,
  );
  const done = await rawGet(cfg, callback, start.cookie);
  const cookie = [start.cookie, done.cookie].filter(Boolean).join("; ");
  if (!/rci_session=/.test(done.cookie))
    throw Error("Responsys did not accept the service sign-in");
  const session = { call: caller(cfg, cookie), email };
  serviceCache.set(workspaceId, { at: Date.now(), session });
  return session;
}

type Member = { email: string; role: string };

/**
 * Prepares the company's Responsys workspace with the platform's service identity (its owner),
 * adds every member with Responsys access, makes sure the business account exists, and switches
 * the signed-in person's session to that workspace. Without a service session (for example an
 * older Responsys), it falls back to doing the same as the person when they own the workspace.
 */
export async function prepareResponsys(
  db: Database,
  cfg: Config,
  who: { userId: string; email: string; workspaceId: string },
  cookie: string,
  call: Call = caller(cfg, cookie),
  service: () => Promise<ServiceSession> = () =>
    serviceSession(db, cfg, who.workspaceId),
): Promise<LinkResult> {
  const result: LinkResult = { added: [] };
  const { rows } = await db.query(
    `SELECT name,brand,responsys_workspace_id AS "rsWorkspace",responsys_account_id AS "rsAccount" FROM workspaces WHERE id=$1`,
    [who.workspaceId],
  );
  const company = rows[0];
  if (!company) return result;
  const brand: Brand = company.brand || {};
  const members: Member[] = (
    await db.query(
      `SELECT u.email,m.role FROM memberships m JOIN users u ON u.id=m.user_id
        WHERE m.workspace_id=$1 AND (m.role='owner' OR m.apps ? 'responsys')`,
      [who.workspaceId],
    )
  ).rows;
  if (!members.some((m) => m.email === who.email))
    members.push({ email: who.email, role: "viewer" });

  let svc: ServiceSession | null = null;
  try {
    svc = await service();
  } catch (e) {
    result.note = `service sign-in unavailable (${(e as Error).message}); using the person's own session`;
  }
  const manager = svc?.call || call;
  let ms = (await manager("GET", "/session")).data;
  if (!ms?.user) return { ...result, note: "Responsys session not found" };
  const mine: { workspaceId: string; name: string; role: string }[] =
    ms.memberships || [];

  // 1. The company's workspace: the linked one, else one with the company's name the manager
  //    owns (set up earlier), else a new one.
  let wsId: string | undefined =
    mine.find((m) => m.workspaceId === company.rsWorkspace)?.workspaceId ||
    mine.find((m) => m.name === company.name && m.role === "owner")
      ?.workspaceId;
  if (!wsId && company.rsWorkspace && svc) {
    // Created earlier by a person: if this person owns it, they hand ownership to the service.
    const own = (await call("GET", "/session")).data;
    const theirs = (own?.memberships || []).find(
      (m: any) => m.workspaceId === company.rsWorkspace && m.role === "owner",
    );
    if (theirs) {
      await call("POST", "/session/workspace", {
        workspaceId: company.rsWorkspace,
      });
      await call("GET", "/session");
      const r = await call("POST", "/workspace/members", {
        email: svc.email,
        role: "owner",
        grants: [],
      });
      if (r.status < 300) {
        ms = (await manager("GET", "/session")).data;
        wsId = company.rsWorkspace;
      }
    }
  }
  if (!wsId && company.rsWorkspace && !svc)
    return {
      ...result,
      note: "Not yet a member of the company's Responsys workspace",
    };
  if (!wsId) {
    const created = await manager("POST", "/workspaces", {
      name: String(company.name).slice(0, 120),
    });
    if (created.status !== 201 || !created.data?.id)
      return { ...result, note: "Responsys did not create the workspace" };
    wsId = created.data.id as string;
  }
  if (company.rsWorkspace !== wsId)
    await db.query(
      "UPDATE workspaces SET responsys_workspace_id=$2 WHERE id=$1",
      [who.workspaceId, wsId],
    );
  await manager("POST", "/session/workspace", { workspaceId: wsId });
  ms = (await manager("GET", "/session")).data;
  result.workspace = wsId;
  const canManage = ms?.workspace?.role === "owner";

  // 2. Members: everyone in the company whose access includes Responsys.
  if (canManage) {
    const current = await manager("GET", "/workspace/members");
    const have = new Map<string, string>(
      (Array.isArray(current.data) ? current.data : []).map((x: any) => [
        String(x.email).toLowerCase(),
        String(x.role),
      ]),
    );
    for (const m of members) {
      const role = RESPONSYS_ROLE[m.role] || "viewer";
      if (
        have.get(m.email) === role ||
        have.get(m.email) === "owner" ||
        m.email === svc?.email
      )
        continue;
      const r = await manager("POST", "/workspace/members", {
        email: m.email,
        role,
        grants: [],
      });
      if (r.status < 300) result.added.push(m.email);
    }
  }

  // 3. The company's business account.
  const accounts = await manager("GET", "/accounts");
  const list: { id: string; name: string; brand?: Record<string, any> }[] = Array.isArray(accounts.data)
    ? accounts.data
    : [];
  // Responsys reads plans from the website itself (AI Simulator step 5), so only a shop feed is passed on.
  const shop = await loadCatalog(db, who.workspaceId).catch(() => null);
  const profile = responsysProfile(brand, shop?.feed?.kind === "website" ? null : shop);
  const wanted = (
    brand.responsysAccount ||
    brand.displayName ||
    company.name
  ).trim();
  let account =
    list.find((a) => a.id === company.rsAccount) ||
    list.find((a) => a.name.toLowerCase() === wanted.toLowerCase());
  if (!account && canManage) {
    const created = await manager("POST", "/accounts", {
      name: wanted.slice(0, 120),
      timezone: brand.timezone || "UTC",
      currency: brand.currency || "USD",
      ...(brand.responsysWebsite || brand.website || profile
        ? {
            brand: {
              ...(brand.responsysWebsite || brand.website
                ? { officialWebsite: brand.responsysWebsite || brand.website }
                : {}),
              ...(profile ? { profile } : {}),
            },
          }
        : {}),
    });
    if (created.status < 300 && created.data?.id) account = created.data;
  }
  if (!account && list.length === 1) account = list[0];
  // Accounts created before Endeavour Group had its own business context were named
  // "Endeavour Group - DM". Rename that account once (its uploads and drafts stay with it).
  if (
    account &&
    canManage &&
    account.name.toLowerCase() === "endeavour group - dm" &&
    wanted.toLowerCase() === "endeavour group" &&
    !list.some((a) => a.name.toLowerCase() === "endeavour group")
  ) {
    const renamed = await manager("PATCH", `/accounts/${account.id}`, {
      name: wanted,
      brand: {
        officialWebsite:
          brand.responsysWebsite || "https://www.endeavourgroup.com.au/",
      },
    });
    if (renamed.status < 300 && renamed.data?.id) account = renamed.data;
  }
  // Other accounts: keep the Responsys account's profile (industry, colours, logo, pages) in step
  // with what the platform read from the official website, so its emails and journeys follow it.
  if (
    account &&
    canManage &&
    profile &&
    stable(account.brand?.profile) !== stable(profile)
  ) {
    const website =
      brand.responsysWebsite || brand.website || account.brand?.officialWebsite;
    const updated = await manager("PATCH", `/accounts/${account.id}`, {
      brand: {
        ...(account.brand || {}),
        ...(website ? { officialWebsite: website } : {}),
        profile,
      },
    });
    if (updated.status < 300 && updated.data?.id) account = updated.data;
  }
  if (account) {
    result.account = account.id;
    if (company.rsAccount !== account.id)
      await db.query(
        "UPDATE workspaces SET responsys_account_id=$2 WHERE id=$1",
        [who.workspaceId, account.id],
      );
  }

  // 4. The person's own session opens that workspace.
  if (svc) {
    const own = (await call("GET", "/session")).data;
    if ((own?.memberships || []).some((m: any) => m.workspaceId === wsId)) {
      if (own?.workspace?.id !== wsId)
        await call("POST", "/session/workspace", { workspaceId: wsId });
    } else
      result.note =
        "This person could not be added to the company's Responsys workspace";
  }
  return result;
}

/** JSON with sorted keys (Postgres jsonb does not keep key order). */
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v as object)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable((v as any)[k])}`)
      .join(",")}}`;
  return JSON.stringify(v ?? null);
}

/**
 * What Responsys needs to brand an Other account: the industry, colours, logo, description and
 * main pages the platform read from the official website. Client templates (Endeavour Group,
 * Amil Dental) have their own content in Responsys and send nothing.
 */
export function responsysProfile(brand: Brand, catalog?: Catalog | null) {
  if (brand.template) return undefined;
  // The shop feed: up to 12 in-stock products (biggest savings first) and up to 4 website offers.
  const shopProducts = catalog
    ? [
        ...pickProducts(catalog.products, "offers", { count: 6 }),
        ...catalog.products.filter((p) => p.availability !== "out_of_stock" && p.url),
      ]
        .filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i)
        .slice(0, 12)
        .map((p) => {
          const s = snap(p);
          const out: ProductSnap = { ...s, id: s.id.slice(0, 200), title: s.title.slice(0, 200), ...(s.currency ? { currency: s.currency.slice(0, 3) } : {}) };
          // Responsys accepts addresses up to 1,000 characters.
          if (out.image && out.image.length > 1000) delete out.image;
          if (out.category) out.category = out.category.slice(0, 80);
          return out;
        })
        .filter((p) => p.url.length <= 1000 && p.title.trim())
    : [];
  const shopOffers = (catalog?.offers || [])
    .filter((o) => o.source === "website" && /^https:\/\/[^\s"'<>]+$/i.test(o.url))
    .slice(0, 4)
    .map((o) => ({ title: o.title.slice(0, 160), text: o.text.slice(0, 600), url: o.url }));
  const shop =
    catalog && (shopProducts.length || shopOffers.length)
      ? { checkedAt: catalog.checkedAt || new Date().toISOString(), products: shopProducts, offers: shopOffers }
      : undefined;
  const hex = (v?: string) =>
    v && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : undefined;
  const logoOk = (v?: string) =>
    v &&
    v.length <= 300_000 &&
    /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[a-z0-9+/=]+)$/i.test(v)
      ? v
      : undefined;
  const pages = (brand.links || [])
    .filter((l) => /^https:\/\/[^\s"'<>]+$/i.test(l.url) && l.url.length <= 500 && l.label?.trim())
    .slice(0, 8)
    .map((l) => ({ label: l.label.trim().slice(0, 60), url: l.url }));
  const out = {
    industry: brand.industry || "general",
    primaryColor: hex(brand.color),
    accentColor: hex(brand.accent),
    logo: logoOk(brand.logos?.primary) || logoOk(brand.logoSource),
    summary: brand.summary?.replace(/\s+/g, " ").trim().slice(0, 600) || undefined,
    pages: pages.length ? pages : undefined,
    shop,
  };
  return Object.fromEntries(
    Object.entries(out).filter(([, v]) => v !== undefined),
  ) as {
    industry: string;
    primaryColor?: string;
    accentColor?: string;
    logo?: string;
    summary?: string;
    pages?: { label: string; url: string }[];
    shop?: {
      checkedAt: string;
      products: ProductSnap[];
      offers: { title: string; text: string; url: string }[];
    };
  };
}

/** Where to send the browser after sign-in: straight to the account's Summary when known. */
export function landingFor(location: string | undefined, link: LinkResult) {
  if (
    !link.account ||
    !location ||
    !location.startsWith("/") ||
    location.startsWith("//")
  )
    return location;
  const u = new URL(location, "http://x");
  if (u.pathname !== "/" || u.searchParams.has("signinError")) return location;
  u.searchParams.set("account", link.account);
  if (!u.searchParams.has("tab")) u.searchParams.set("tab", "briefing");
  return u.pathname + u.search;
}

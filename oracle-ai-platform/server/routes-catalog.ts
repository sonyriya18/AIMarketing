// Products & offers: the company's product catalogue from its online shop feed (or an uploaded
// product file) and the offers published on its website. Shared by Eloqua emails, Unity
// audiences, Infinity product pages and Responsys (through the account profile).
import express from "express";
import { z } from "zod";
import type { Database } from "./db";
import type { Config } from "./config";
import { asyncRoute, requireWorkspace } from "./auth";
import { HttpError, audit } from "./security";
import { buildCatalog, fetchFeed, fetchWebsiteOffers, parseFeed, responsysCsv } from "./catalog-feed";
import { isStale, type Catalog } from "../shared/products";
import type { Brand } from "../shared/clients";
import { readWebsiteCatalog } from "./website-catalog";

const EMPTY: Catalog = { feed: null, products: [], offers: [], checkedAt: null, skipped: 0, categories: [] };

// The shop-feed catalogue is optional and off unless SHOP_FEED=on. While it is off, the screens
// use the official website instead: its plans (with published prices), products or brand pages,
// read automatically and kept for a few hours. An earlier upload stays stored but unused.
let enabled = false;
export const shopFeedEnabled = () => enabled;
/** Website catalogues are read again after this many hours. */
const WEBSITE_HOURS = 6;

async function stored(db: Database, workspaceId: string): Promise<Catalog | null> {
  return db.tenant(workspaceId, async (tx) => {
    const r = await tx.query("SELECT data FROM catalogs WHERE workspace_id=$1", [workspaceId]);
    return (r.rows[0]?.data as Catalog) || null;
  });
}

export async function loadCatalog(db: Database, workspaceId: string): Promise<Catalog> {
  const data = await stored(db, workspaceId);
  if (enabled) return data || EMPTY;
  return data?.feed?.kind === "website" ? data : memory.get(workspaceId) || EMPTY;
}

const memory = new Map<string, Catalog>();
const reading = new Map<string, Promise<Catalog>>();

/** The official website as a catalogue (stored for a few hours; never replaces an uploaded catalogue). */
export async function websiteCatalog(db: Database, workspaceId: string, userId: string, refresh = false): Promise<Catalog> {
  const current = await stored(db, workspaceId);
  const own = current?.feed?.kind === "website" ? current : memory.get(workspaceId) || null;
  const fresh = own?.checkedAt && Date.now() - Date.parse(own.checkedAt) < WEBSITE_HOURS * 3600_000;
  if (own && fresh && !refresh) return own;
  const brand = await brandOf(db, workspaceId);
  if (!brand.website) return own || EMPTY;
  if (!reading.has(workspaceId))
    reading.set(
      workspaceId,
      (async () => {
        try {
          const catalog = await readWebsiteCatalog(brand.website!);
          if (!current || current.feed?.kind === "website") await save(db, workspaceId, userId, catalog, "catalog.website_read");
          else memory.set(workspaceId, catalog);
          return catalog;
        } catch {
          // Unreadable right now: keep what we had, and do not try again on every screen for a while.
          const keep = own || { ...EMPTY, feed: { kind: "website" as const, url: brand.website }, checkedAt: new Date().toISOString() };
          if (!own) memory.set(workspaceId, keep);
          return keep;
        } finally {
          reading.delete(workspaceId);
        }
      })(),
    );
  return reading.get(workspaceId)!;
}

async function save(db: Database, workspaceId: string, userId: string, catalog: Catalog, event: string) {
  await db.tenant(workspaceId, async (tx) => {
    await tx.query(
      `INSERT INTO catalogs(workspace_id,data,checked_at,updated_at,updated_by) VALUES($1,$2,$3,now(),$4)
       ON CONFLICT(workspace_id) DO UPDATE SET data=EXCLUDED.data,checked_at=EXCLUDED.checked_at,updated_at=now(),updated_by=EXCLUDED.updated_by`,
      [workspaceId, JSON.stringify(catalog), catalog.checkedAt, userId],
    );
    await audit(tx, workspaceId, userId, event, workspaceId, {
      products: catalog.products.length,
      offers: catalog.offers.length,
      feed: catalog.feed?.kind || null,
    });
  });
}

async function brandOf(db: Database, workspaceId: string): Promise<Brand> {
  const r = await db.query("SELECT brand FROM workspaces WHERE id=$1", [workspaceId]);
  return (r.rows[0]?.brand as Brand) || {};
}

const message = (e: unknown) => {
  const m = e instanceof Error ? e.message : String(e);
  if (/abort/i.test(m)) return "The shop feed took too long to answer";
  if (/ENOTFOUND|EAI_AGAIN/.test(m)) return "The shop feed address could not be found";
  return m.slice(0, 200);
};

/** A summary for screens that only need counts (home cards, builders). */
export function catalogView(c: Catalog, full = true) {
  return {
    ...c,
    products: full ? c.products : c.products.slice(0, 60),
    total: c.products.length,
    stale: c.products.length ? isStale(c.checkedAt) : false,
  };
}

export function registerCatalog(api: express.Router, db: Database, cfg: Config) {
  enabled = cfg.shopFeed;
  if (!enabled) {
    // Website mode: plans, products or brand pages published on the official website.
    api.get(
      "/catalog",
      asyncRoute(async (req, res) => {
        const c = requireWorkspace(req);
        const cat = await websiteCatalog(db, c.workspaceId, c.userId, req.query.refresh === "1");
        if (!cat.products.length && !cat.offers.length)
          return void res.status(404).json({ error: "No plans, products or brand pages were found on the official website." });
        res.json(catalogView(cat, req.query.full !== "0"));
      }),
    );
    api.all(/^\/catalog(\/.*)?$/, (_req, res) => {
      res.status(404).json({ error: "The shop feed is turned off (SHOP_FEED=on turns it on)." });
    });
    return;
  }
  api.get(
    "/catalog",
    asyncRoute(async (req, res) => {
      const c = requireWorkspace(req);
      res.json(catalogView(await loadCatalog(db, c.workspaceId), req.query.full !== "0"));
    }),
  );

  // Connect the online shop feed (Google Merchant, Shopify, CSV or JSON address), or try the
  // Shopify store at the official website when no address is given. Refresh uses the saved address.
  api.post(
    "/catalog/connect",
    asyncRoute(async (req, res) => {
      const c = requireWorkspace(req, true);
      const body = z.object({ feedUrl: z.string().trim().max(2000).optional(), refresh: z.boolean().optional() }).parse(req.body || {});
      const brand = await brandOf(db, c.workspaceId);
      const current = await loadCatalog(db, c.workspaceId);
      if (body.refresh && current.feed && !current.feed.url) throw new HttpError(422, "This catalogue came from an uploaded file: upload the new file to update it");
      const feedUrl = body.refresh ? current.feed?.url : body.feedUrl || undefined;
      const checkedAt = new Date().toISOString();
      let got;
      try {
        got = await fetchFeed(feedUrl, brand.website);
      } catch (e) {
        throw new HttpError(422, `The shop feed could not be read: ${message(e)}`);
      }
      const offers = await fetchWebsiteOffers(brand.website, checkedAt);
      const catalog = buildCatalog(got.feed, got, offers, checkedAt);
      await save(db, c.workspaceId, c.userId, catalog, body.refresh ? "catalog.refreshed" : "catalog.connected");
      res.json(catalogView(catalog));
    }),
  );

  // Upload a product file (Google Merchant XML, CSV or JSON) exported from the shop.
  api.post(
    "/catalog/upload",
    asyncRoute(async (req, res) => {
      const c = requireWorkspace(req, true);
      const body = z.object({ content: z.string().min(1).max(5_500_000), name: z.string().trim().max(200).optional() }).parse(req.body || {});
      const brand = await brandOf(db, c.workspaceId);
      let parsed;
      try {
        parsed = parseFeed(body.content, brand.website);
      } catch (e) {
        throw new HttpError(422, `The product file could not be read: ${message(e)}`);
      }
      const checkedAt = new Date().toISOString();
      const offers = await fetchWebsiteOffers(brand.website, checkedAt);
      const catalog = buildCatalog({ kind: parsed.kind, fileName: body.name || "products" }, parsed, offers, checkedAt);
      await save(db, c.workspaceId, c.userId, catalog, "catalog.uploaded");
      res.json(catalogView(catalog));
    }),
  );

  api.delete(
    "/catalog",
    asyncRoute(async (req, res) => {
      const c = requireWorkspace(req, true);
      await db.tenant(c.workspaceId, async (tx) => {
        await tx.query("DELETE FROM catalogs WHERE workspace_id=$1", [c.workspaceId]);
        await audit(tx, c.workspaceId, c.userId, "catalog.removed", c.workspaceId, {});
      });
      res.json(catalogView(EMPTY));
    }),
  );

  // For Responsys: the catalogue as a supplemental table import file (PRODUCT_ID key).
  api.get(
    "/catalog/responsys.csv",
    asyncRoute(async (req, res) => {
      const c = requireWorkspace(req);
      const cat = await loadCatalog(db, c.workspaceId);
      if (!cat.products.length) throw new HttpError(404, "No products in the catalogue yet");
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="PRODUCT_CATALOG.csv"');
      res.send("﻿" + responsysCsv(cat.products));
    }),
  );
}

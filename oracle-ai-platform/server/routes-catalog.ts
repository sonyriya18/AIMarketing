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

const EMPTY: Catalog = { feed: null, products: [], offers: [], checkedAt: null, skipped: 0, categories: [] };

// The product catalogue is optional and off unless SHOP_FEED=on. While it is off, no screen or
// application sees a catalogue (an earlier upload stays stored but unused).
let enabled = false;
export const shopFeedEnabled = () => enabled;

export async function loadCatalog(db: Database, workspaceId: string): Promise<Catalog> {
  if (!enabled) return EMPTY;
  return db.tenant(workspaceId, async (tx) => {
    const r = await tx.query("SELECT data FROM catalogs WHERE workspace_id=$1", [workspaceId]);
    return (r.rows[0]?.data as Catalog) || EMPTY;
  });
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
    api.all(/^\/catalog(\/.*)?$/, (_req, res) => {
      res.status(404).json({ error: "The product catalogue is turned off (SHOP_FEED=on turns it on)." });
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

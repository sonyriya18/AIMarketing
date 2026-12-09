// Products & offers: the company's online shop feed (or an uploaded product file) and the offers
// on its website. One catalogue per company, used by Eloqua and Responsys emails, Unity audiences
// and Infinity product pages.
import React, { useEffect, useMemo, useState } from "react";
import { Download, ExternalLink, RefreshCw, ShoppingBag, Store, Tag, Trash2, Upload } from "lucide-react";
import { api } from "./api";
import { Button, ErrorBox, Field, Panel } from "./ui";
import { discountPct, money, onSale, priceText, type Catalog, type Offer, type Product } from "../shared/products";

export type CatalogData = Catalog & { total: number; stale: boolean };

/** The company's catalogue (null while loading). */
export function useCatalog(full = true) {
  const [data, setData] = useState<CatalogData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const load = () =>
    api<CatalogData>("/catalog" + (full ? "" : "?full=0"))
      .then(setData)
      .catch(setError);
  useEffect(() => {
    void load();
  }, []);
  return { data, setData, error, reload: load };
}

export const ago = (iso: string | null | undefined) => {
  if (!iso) return "never";
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
};

const FEEDS: Record<string, string> = {
  merchant: "Google Merchant feed",
  shopify: "Shopify store",
  csv: "CSV product file",
  json: "JSON product file",
};

export function ProductCard({ p, compact = false, action }: { p: Product; compact?: boolean; action?: React.ReactNode }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={"pc-card" + (compact ? " compact" : "")} data-product={p.id}>
      <div className="pc-image">
        {p.image && !broken ? (
          <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
        ) : (
          <ShoppingBag size={compact ? 20 : 28} aria-hidden />
        )}
        {onSale(p) && <span className="pc-badge">-{discountPct(p)}%</span>}
      </div>
      <div className="pc-body">
        {p.category && <span className="pc-cat">{p.category}</span>}
        <strong title={p.title}>{p.title}</strong>
        <span className="pc-price">
          {p.kind === "brand" || p.kind === "page" ? null : p.plan ? (
            <b>{priceText(p)}</b>
          ) : onSale(p) ? (
            <>
              <b>{money(p.salePrice, p.currency)}</b> <s>{money(p.price, p.currency)}</s>
            </>
          ) : (
            <b>{money(p.price, p.currency) || "Price on website"}</b>
          )}
        </span>
        {!p.kind || p.kind === "product" ? (
          <span className={"pc-stock " + p.availability}>
            {p.availability === "in_stock" ? "In stock" : p.availability === "out_of_stock" ? "Out of stock" : p.availability === "preorder" ? "Pre-order" : "Stock not stated"}
          </span>
        ) : null}
        <span className="pc-links">
          <a href={p.url} target="_blank" rel="noreferrer">
            {p.kind === "plan" ? "View plan" : p.kind === "brand" ? "View brand page" : p.kind === "page" ? "View page" : "View product"} <ExternalLink size={12} />
          </a>
          {action}
        </span>
      </div>
    </div>
  );
}

export function OfferCard({ o, action }: { o: Offer; action?: React.ReactNode }) {
  return (
    <div className="offer-card" data-offer={o.id}>
      <span className={"badge " + (o.source === "website" ? "ai" : "rules")}>
        <Tag size={12} /> {o.source === "website" ? "Website offer" : "Sale price in feed"}
      </span>
      <strong>{o.title}</strong>
      <p>{o.text}</p>
      <small>
        Checked {ago(o.checkedAt)} ·{" "}
        <a href={o.url} target="_blank" rel="noreferrer">
          Source <ExternalLink size={11} />
        </a>
      </small>
      {action}
    </div>
  );
}

export function CatalogPanel({ name, website, canWrite }: { name: string; website?: string; canWrite: boolean }) {
  const { data, setData, error: loadError } = useCatalog();
  const [feedUrl, setFeedUrl] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [only, setOnly] = useState<"all" | "sale" | "stock">("all");
  const [shown, setShown] = useState(12);
  const run = async (what: string, fn: () => Promise<CatalogData>) => {
    setBusy(what);
    setError(null);
    try {
      setData(await fn());
      setShown(12);
    } catch (e) {
      setError(e);
    } finally {
      setBusy("");
    }
  };
  const upload = (file: File) =>
    run("upload", async () => api<CatalogData>("/catalog/upload", { content: await file.text(), name: file.name }));
  const list = useMemo(() => {
    const words = q.trim().toLowerCase();
    return (data?.products || []).filter(
      (p) =>
        (!words || `${p.title} ${p.brand || ""} ${p.category || ""}`.toLowerCase().includes(words)) &&
        (!cat || p.category === cat) &&
        (only === "all" || (only === "sale" ? onSale(p) : p.availability === "in_stock")),
    );
  }, [data, q, cat, only]);
  const stats = useMemo(() => {
    const ps = data?.products || [];
    return {
      sale: ps.filter(onSale).length,
      out: ps.filter((p) => p.availability === "out_of_stock").length,
    };
  }, [data]);
  const uploadButton = (
    <label className={"button" + (canWrite ? "" : " disabled")}>
      <Upload size={15} /> {data?.products.length ? "Upload new file" : "Upload product file"}
      <input
        type="file"
        accept=".xml,.csv,.tsv,.txt,.json"
        hidden
        disabled={!canWrite || !!busy}
        aria-label="Upload product file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void upload(f);
        }}
      />
    </label>
  );
  return (
    <section className="catalog" aria-label="Products and offers">
      <Panel
        title="Products & offers"
        subtitle={`${name}'s product catalogue from its online shop, and the offers published on its website. Used in Eloqua and Responsys emails, Unity audiences and Infinity product reports. Prices and offers are copied from the source, never invented.`}
        extra={
          data?.products.length ? (
            <div className="button-row tight">
              {data.feed?.url && canWrite && (
                <Button busy={busy === "refresh"} onClick={() => run("refresh", () => api("/catalog/connect", { refresh: true }))}>
                  <RefreshCw size={15} /> Refresh
                </Button>
              )}
              {canWrite && uploadButton}
              <a className="button" href="/api/catalog/responsys.csv" download>
                <Download size={15} /> For Responsys
              </a>
            </div>
          ) : undefined
        }
      >
        <ErrorBox error={error || loadError} />
        {!data ? null : !data.products.length ? (
          <div className="catalog-connect">
            <div className="catalog-connect-intro">
              <Store size={28} aria-hidden />
              <div>
                <strong>Connect the online shop</strong>
                <p>
                  Paste the shop's product feed address: a Google Merchant Center feed (XML), a Shopify store, or a CSV or JSON product file. Or upload the file exported from the shop. Only public HTTPS addresses are read.
                </p>
              </div>
            </div>
            <form
              className="form-row"
              onSubmit={(e) => {
                e.preventDefault();
                void run("connect", () => api("/catalog/connect", { feedUrl }));
              }}
            >
              <Field label="Shop feed address" hint="For example https://shop.example.com/feeds/google.xml or https://store.example.com/products.json">
                <input value={feedUrl} onChange={(e) => setFeedUrl(e.target.value)} placeholder="https://" type="url" required disabled={!canWrite} />
              </Field>
              <Button primary busy={busy === "connect"} disabled={!canWrite}>
                <Store size={15} /> Connect feed
              </Button>
              {website && (
                <Button type="button" busy={busy === "shopify"} disabled={!canWrite} onClick={() => run("shopify", () => api("/catalog/connect", {}))}>
                  Try the Shopify store at {new URL(website).hostname.replace(/^www\./, "")}
                </Button>
              )}
              {uploadButton}
            </form>
            {busy === "upload" && <p className="muted">Reading the product file…</p>}
          </div>
        ) : (
          <>
            <div className="catalog-kpis" data-testid="catalog-kpis">
              <div>
                <strong>{data.total.toLocaleString()}</strong>
                <span>products</span>
              </div>
              <div>
                <strong>{data.categories.length}</strong>
                <span>categories</span>
              </div>
              <div>
                <strong>{stats.sale}</strong>
                <span>on sale</span>
              </div>
              <div>
                <strong>{stats.out}</strong>
                <span>out of stock</span>
              </div>
              <div>
                <strong>{data.offers.filter((o) => o.source === "website").length}</strong>
                <span>website offers</span>
              </div>
              <div className={data.stale ? "warn" : ""}>
                <strong>{ago(data.checkedAt)}</strong>
                <span>
                  {data.feed ? FEEDS[data.feed.kind] : "Catalogue"}
                  {data.stale ? " · check prices before sending" : " · prices checked"}
                </span>
              </div>
            </div>
            {data.offers.length > 0 && (
              <>
                <h3 className="catalog-h">Current offers</h3>
                <div className="offer-grid">
                  {data.offers.slice(0, 6).map((o) => (
                    <OfferCard key={o.id} o={o} />
                  ))}
                </div>
              </>
            )}
            <h3 className="catalog-h">Products</h3>
            <div className="catalog-filters">
              <input aria-label="Search products" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
              <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value="">All categories</option>
                {data.categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </select>
              <div className="segmented" role="group" aria-label="Show">
                {(["all", "sale", "stock"] as const).map((k) => (
                  <button key={k} type="button" className={only === k ? "active" : ""} aria-pressed={only === k} onClick={() => setOnly(k)}>
                    {k === "all" ? "All" : k === "sale" ? "On sale" : "In stock"}
                  </button>
                ))}
              </div>
            </div>
            <div className="pc-grid">
              {list.slice(0, shown).map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
            {list.length > shown && (
              <div className="button-row">
                <Button onClick={() => setShown(shown + 12)}>Show more ({list.length - shown})</Button>
              </div>
            )}
            {canWrite && (
              <div className="button-row">
                <Button
                  busy={busy === "remove"}
                  onClick={() => {
                    if (confirm("Remove the product catalogue for this company?")) void run("remove", () => api("/catalog", undefined, "DELETE"));
                  }}
                >
                  <Trash2 size={15} /> Remove catalogue
                </Button>
              </div>
            )}
          </>
        )}
      </Panel>
    </section>
  );
}

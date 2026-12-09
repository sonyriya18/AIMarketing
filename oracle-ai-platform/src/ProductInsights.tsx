// Product insights from the shop feed: Infinity product pages (which products get visits, which
// are sold out but still visited, which sale items nobody sees) and Unity product audiences.
import React, { useMemo } from "react";
import { ShoppingBag, Users } from "lucide-react";
import { Panel } from "./ui";
import { ago, useCatalog } from "./Catalog";
import { money, onSale, priceText, productAudiences, productPages, type PageInsight } from "../shared/products";
import type { Studio } from "../shared/catalog";

const INSIGHT: Record<PageInsight, { label: string; tone: string; action: string }> = {
  sold_out_traffic: {
    label: "Sold out, still visited",
    tone: "bad",
    action: "Add a back-in-stock alert and show in-stock alternatives on the page",
  },
  sale_low_traffic: {
    label: "On sale, few visits",
    tone: "warn",
    action: "Feature it in the next email's product block",
  },
  popular: { label: "Popular", tone: "good", action: "Use it in “Picked for you” emails" },
  steady: { label: "Steady", tone: "", action: "No action needed" },
};

/** Values already in percent (e.g. 12.5 for 12.5%). */
const pct = (v: number | null) => (v === null ? "–" : `${Math.round(v * 10) / 10}%`);

/** Infinity: the website's product pages joined to the shop catalogue. */
export function ProductPages({ studio, onSelect }: { studio: Studio; onSelect: (key: string) => void }) {
  const shop = useCatalog(true).data;
  const r = useMemo(
    () =>
      shop?.products.length
        ? productPages(
            studio.entities.filter((e) => e.group === "pages"),
            shop.products,
          )
        : null,
    [shop, studio],
  );
  if (!shop?.products.length || !r) return null;
  const site = shop.feed?.kind === "website";
  // From the official website: shown only when this data has visits on those plan or product pages.
  if (site && !r.rows.length) return null;
  const noun = shop.products.every((p) => p.kind === "brand") ? "brand pages" : shop.products.every((p) => p.kind === "brand" || p.kind === "page") ? "website pages" : shop.products.some((p) => p.kind === "plan") ? "plans" : "products";
  return (
    <Panel
      title={site && noun === "plans" ? "Plan pages" : site && noun === "brand pages" ? "Brand pages" : site && noun === "website pages" ? "Website pages" : "Product pages"}
      subtitle={
        site
          ? `Website page traffic joined to the ${shop.total.toLocaleString()} ${noun} published on the official website (read ${ago(shop.checkedAt)}).`
          : `Website page traffic joined to the ${shop.total.toLocaleString()} products in the shop feed (prices and stock checked ${ago(shop.checkedAt)}).`
      }
    >
      <section className="product-pages" aria-label="Product pages">
        {!r.rows.length ? (
          <p className="notice">
            None of the {r.pagesChecked} pages in this data matches a product address in the shop
            feed. Product pages appear here once the tracked page addresses use the shop's product
            links.
          </p>
        ) : (
          <>
            <div className="catalog-kpis four" data-testid="product-page-kpis">
              <div>
                <strong>{r.rows.length}</strong>
                <span>product pages with traffic</span>
              </div>
              <div>
                <strong>{r.productViews.toLocaleString()}</strong>
                <span>{r.measure === "views" ? "product page views" : "sessions on product pages"}</span>
              </div>
              <div>
                <strong>{pct(r.share === null ? null : r.share * 100)}</strong>
                <span>of all {r.measure === "views" ? "page views" : "page sessions"}</span>
              </div>
              <div className={r.soldOutViews ? "bad" : ""}>
                <strong>{r.soldOutViews.toLocaleString()}</strong>
                <span>{r.measure === "views" ? "views" : "sessions"} on sold-out products</span>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th className="num">{r.measure === "views" ? "Page views" : "Sessions"}</th>
                    <th className="num">Conversion</th>
                    <th>What to do</th>
                  </tr>
                </thead>
                <tbody>
                  {r.rows.map((row) => {
                    const p = row.product;
                    const ins = INSIGHT[row.insight];
                    return (
                      <tr key={row.key}>
                        <td>
                          <button className="link-button pp-cell" onClick={() => onSelect(row.key)}>
                            {p.image ? (
                              <img src={p.image} alt="" referrerPolicy="no-referrer" />
                            ) : (
                              <ShoppingBag size={16} aria-hidden />
                            )}
                            <span>
                              {p.title}
                              <small>{row.page}</small>
                            </span>
                          </button>
                        </td>
                        <td>
                          {p.kind === "brand" || p.kind === "page" ? (
                            "–"
                          ) : p.plan ? (
                            priceText(p)
                          ) : onSale(p) ? (
                            <>
                              <b>{money(p.salePrice, p.currency)}</b>{" "}
                              <s className="muted">{money(p.price, p.currency)}</s>
                            </>
                          ) : (
                            money(p.price, p.currency) || "–"
                          )}
                        </td>
                        <td>{p.kind && p.kind !== "product" ? "Published" : p.availability === "out_of_stock" ? "Out of stock" : p.availability === "preorder" ? "Pre-order" : "In stock"}</td>
                        <td className="num">{row.views.toLocaleString()}</td>
                        <td className="num">{pct(row.conversion)}</td>
                        <td>
                          <span className={"insight-tag " + ins.tone}>{ins.label}</span>
                          <small className="insight-action">{ins.action}</small>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </Panel>
  );
}

/** Unity: audiences built around what people look at in the shop. */
export function ProductAudiences({ brand, onUse }: { brand: string; onUse: (request: string) => void }) {
  const shop = useCatalog(true).data;
  if (!shop?.products.length) return null;
  const ideas = productAudiences(shop, brand);
  if (!ideas.length) return null;
  return (
    <section className="product-audiences" aria-label="Product audiences" data-testid="product-audiences">
      <h3 className="builder-h">
        <Users size={15} aria-hidden />{" "}
        {shop.feed?.kind === "website"
          ? `Who gets which ${shop.products.some((p) => p.kind === "plan") || shop.offers.length ? "offer" : "content"}: audiences from the ${brand} website`
          : `Product-interest audiences from the ${brand} shop`}
      </h3>
      {shop.feed?.kind === "website" && (
        <p className="muted">
          As published on the official website (read {ago(shop.checkedAt)}).
          {shop.products.some((p) => p.kind === "plan")
            ? " Prospects get the plan cards; member benefits go to current members only."
            : shop.offers.some((o) => o.audience === "members")
              ? " Member benefits go to current members only."
              : ""}
        </p>
      )}
      <div className="strategy-grid">
        {ideas.map((a) => (
          <div className="strategy-card" key={a.id}>
            <strong>{a.name}</strong>
            <p>{a.who}</p>
            <small>
              {a.id === "members"
                ? "Member benefits, current members only"
                : `${a.size.products} ${a.id.startsWith("plans:") ? (a.size.products === 1 ? "plan" : "plans") : a.id === "brands" ? (a.size.products === 1 ? "brand page" : "brand pages") : a.id === "news" ? (a.size.products === 1 ? "article" : "articles") : a.id === "pages" ? (a.size.products === 1 ? "page" : "pages") : a.size.products === 1 ? "product" : "products"}`}
              {a.size.onSale ? ` · ${a.size.onSale} on sale` : ""}
            </small>
            <p className="muted">Activate: {a.activation}</p>
            <button type="button" className="chip" onClick={() => onUse(a.request)}>
              Build this audience
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

# Demo script: Products & offers across Oracle Responsys, Eloqua, Unity and Infinity

> **Final-18:** the product catalogue is now **turned off by default**, and the Products & offers section is not shown. For the meeting, use `MEETING-SCRIPT.md`. This script applies only after you add `SHOP_FEED=on` to `.env` and restart.

A 12-minute walkthrough with what to **click** and what to **say**.
The tone is confident and focused on business results: lead with the outcome, then show the proof.

---

## Before the demo (10 minutes, the day before)

1. Start the platform on the demo PC (`2-START.cmd`) and sign in.
2. Check the AI key is set (`3-CHECK-AI.cmd`). Packages never include your key, so add it again on a new PC.
3. Choose the account you will show:
   - **A real retailer** (best): use *Other account* with the client's website, then connect its real shop feed.
   - **Backup with no internet**: upload `examples\SYNTHETIC-shop-feed.xml`. It holds 12 made-up outdoor products (no photos, so the cards show a bag icon). Say it is demo data.
4. **Connect the shop first, then load the sample data** in Eloqua, Unity and Infinity, so the Infinity sample uses real product pages.
5. In Responsys, upload the sample campaign file once, so the AI Simulator has a baseline.
6. Keep these tabs ready: Home → Products & offers, Eloqua → Email Builder, Unity → Audience Builder, Infinity → Analyze Journey, Responsys → AI Simulator.

> Sample data is labelled **synthetic** in the app. If someone asks, say so: "The engagement numbers are demo data; the products, prices and offers come straight from the shop."

---

## 1. Opening (30 seconds)

**Say:**
> "Most marketing teams run four Oracle tools and a shop that don't talk to each other. Emails promote products that are sold out, prices go stale, and nobody connects website traffic to the catalogue. Today I'll show one hub where the client's own shop drives every channel: email, audiences, web analytics and Responsys journeys. And every price is real, with the date it was checked."

---

## 2. Connect the shop (2 minutes)

**Click:** Home → **Products & offers** → paste the feed address → **Connect feed**.
(Or **Try the Shopify store at …**, or **Upload product file**.)

**Point at:** the six tiles (products, categories, on sale, out of stock, website offers, last checked), then **Current offers**, then the product grid.

**Say:**
> "We plug in the feed the client already keeps for Google Shopping or Shopify, with no new integration project. In seconds we have the full catalogue: categories, sale prices and stock.
> We also read the live promotions on their homepage, **word for word**. Nothing is paraphrased and nothing is invented. Every offer links back to its source and shows when we checked it.
> This is now our single source of truth for every channel."

**If asked "Is it secure?":**
> "It only reads public HTTPS pages, with size and time limits. Every connection and refresh is recorded in the audit log, and viewers can't change it."

---

## 3. Eloqua: from catalogue to campaign in one click (3 minutes)

**Click:** Eloqua → **Email Builder** → *Start from* → **Picked for you – products & offers from the shop**.

**Point at:** the email preview: brand header, the **Current offer** box, the product cards with *Save 27%*, the sale and list prices, and **Shop now**. Then point at the line under the cards: *"Prices and availability as listed on … on 9 Dec 2026"*.

**Say:**
> "This email was built in one click. The offer is the exact homepage wording. The products are the biggest current savings, and the system never picks anything out of stock.
> Look at the **Checks** panel. It stops us sending an email with stale prices: if prices are more than 24 hours old, a product sells out or a price changes, it tells us, and one click on **Refresh products** fixes it.
> That's how we protect the customer experience and stop wasted spend on products we can't sell."

**Optional:** open a product block and switch *Which products* to **Category: Tents** or **Chosen by hand**.
**Optional (AI on):** in **Refine with AI** click *Make the tone friendlier*.
> "The AI can polish the copy, but it can't touch prices or offers. Those blocks are locked to the source."

---

## 4. Unity: audiences built around what people want (2 minutes)

**Click:** Unity → **Audience Builder** → scroll to **Product-interest audiences from the … shop**.

**Point at:** *Tents browsers*, *Deal seekers* and *Waiting for stock*, with the activation line on each card.

**Say:**
> "Here the catalogue turns into segments: people who browsed a category and didn't buy, people who respond to sales, and people waiting for a sold-out item.
> Each card comes with its activation play: which email and which products. One click on **Build this audience** (with the AI key on) drafts the segment, maps it to the fields this Unity instance actually has, and shows how many people match.
> We go from 'one email for everyone' to intent-based marketing, without a data science project."

---

## 5. Infinity: where web traffic meets the catalogue (2 minutes)

**Click:** Infinity → **Analyze Journey** → **Product pages**.

**Point at:** the red tile *sessions on sold-out products*, then the table rows tagged **Sold out, still visited**, **On sale, few visits** and **Popular**.

**Say:**
> "This is the view most retailers don't have: web analytics joined to the catalogue.
> This product is **sold out but still getting traffic**. That's demand we're losing today. The recommendation is a back-in-stock alert and in-stock alternatives on the page.
> When a sale item gets few visits, we feature it in the next email. Popular products go into the 'Picked for you' emails.
> So the analytics doesn't just report. It tells the team what to do next, product by product."

---

## 6. Responsys: the same shop in the journeys (2 minutes)

**Click:** Responsys → **AI Simulator** → *Recommended Campaigns & Templates* → pick a campaign and template → **Create campaign** → scroll the left panel to **Products & offers from the shop**. Choose **Biggest savings · 3 products**, then **Use offer: …**.

**Point at:** the offer box and the product grid in the Responsys preview, then **Copy RPL** / **Download .htm**.

**Say:**
> "The same catalogue and the same offers flow into Responsys, in the client's brand colours and logo. Here the team gets Responsys-ready HTML.
> For teams that run product recommendations inside Responsys itself, **For Responsys** on the home page exports the full catalogue as a supplemental table file.
> One source of truth, four Oracle channels, and consistent pricing everywhere."

---

## 7. Close (45 seconds)

**Say:**
> "To sum up:
> 1. **Faster time to market.** A product-led campaign takes one click instead of a day of copy-pasting prices.
> 2. **Protected revenue and trust.** There are no sold-out or mispriced products in emails, and every price and offer can be traced to its source.
> 3. **Intent-led growth.** Product audiences in Unity and product-page insights in Infinity show the team exactly where demand is.
> 4. **Governed by design.** Everything is a draft with an approval step and an audit trail. Nothing goes live in Oracle without sign-off.
> The next step is to connect the live feeds for a pilot brand and measure the uplift over the next campaign cycle."

---

## Likely questions and short answers

| Question | Answer |
|---|---|
| "Does it send to Oracle automatically?" | "Not today, by design. Everything is a reviewed draft. A controlled 'Send to Oracle' step with approval and an audit log is the next phase." |
| "Where do prices come from? Can the AI make them up?" | "Only from the shop feed and the website, with the time checked. The AI can't write or change product or offer blocks, and any number it adds that isn't in the sources is rejected." |
| "What feeds work?" | "Google Merchant (the same feed as Google Shopping), Shopify stores, or a CSV or JSON export. That covers most retailers." |
| "How fresh is it?" | "Click **Refresh** any time. The email checks warn when prices are more than 24 hours old." |
| "What about clients without a shop, like a corporate site?" | "Everything else works as before. The product features switch on as soon as a feed is connected." |
| "Is customer data shared?" | "No. The catalogue is product data only, stored per client with row-level security. Customer data stays in the client's own Oracle tools." |

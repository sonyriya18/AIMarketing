# Responsys inside the platform (single sign-on)

Responsys is the 4th tool in the platform. It is your Responsys application (with one documented content addition, below), opened from a company's home page. The platform does the sign-in, so:

- only companies whose subscription includes **Oracle Responsys** can open it;
- the person arrives in Responsys already signed in, with their platform email.

No Responsys code is changed. Only Responsys's local settings file (`.env.local`) is switched from its own email sign-in to "sign in with the platform". A backup is kept.

> **Current release (Windows package).** The `responsys/` folder is now the supplied Responsys Windows release (`AIMarketing-Claude-Upload.zip` with `AIMarketing-Dependencies-Part01`–`Part07`), unchanged except for the Endeavour Group content pack and the Other-account and Period changes described under *Changes to the supplied Responsys* (`node preservation/verify-responsys.mjs` checks 186 files against the current baseline; the supplied release's fingerprints are kept in `preservation/RESPONSYS_SUPPLIED_BASELINE.json`). It brings its own Node.js 24 (`responsys\runtime\node`) and PostgreSQL 16 (`responsys\runtime\pgsql`). `1-SETUP.cmd` runs its own `Setup.ps1` once to create its private database in `responsys\.local`. When the platform starts, it starts that database and runs Responsys the same way its `Start.ps1` does (`server/index.ts` with the prebuilt screens), with the platform's sign-in and ChatGPT settings passed in as environment variables. Nothing needs to be installed on the PC. See `START-HERE-WINDOWS.md`.

## Easiest: one port (3006), one login
Set `RESPONSYS_DIR=<your Responsys folder>` in the platform's `.env`, then run `npm run dev`. The platform:
- starts Responsys itself;
- serves it at http://responsys.localhost:3006;
- passes Responsys its sign-in settings as environment variables (generated secret, platform issuer).

Nothing in Responsys's folder is changed, and Responsys keeps its own database and AI settings from its `.env.local`. The `responsys:link` command below is only needed when Responsys runs separately (for example on another server).

## How it works

1. A user clicks **Oracle Responsys** on their company's home page.
2. Responsys opens in a new tab and asks the platform to sign the user in.
3. The platform checks all of these before answering:
   - the user is signed in to the platform;
   - their current company is active;
   - Responsys is in that company's subscription, inside its start and end dates;
   - the user has been given Responsys access;
   - Responsys's address is the one registered for that company.
4. If every check passes, Responsys receives a one-time code (valid 60 seconds) and signs the user in. If not, the user sees "Responsys is not part of your subscription" and Responsys is never reached.

**Technical details.** The platform is a minimal OpenID Connect provider at `<platform address>/sso`:

- Authorization code flow with PKCE (S256), state and nonce.
- RS256-signed ID tokens. The signing key is created on first use and stored encrypted in the platform database.
- One registered client, `responsys-v17`, with a shared secret.
- The subscription is checked again when the token is issued.

## Set it up on your PC (one time)

Before you start:

- Responsys already works on its own (you ran `npm ci` and `npm run setup:local` in its folder);
- the platform runs from the `oracle-ai-platform` folder.

1. Open a terminal in the `oracle-ai-platform` folder and run (use your own Responsys folder path):
   ```
   npm run responsys:link -- "C:\Users\Sony\path\to\AIMarketing"
   ```
   This does four things:
   - backs up Responsys's `.env.local` to `.env.local.before-sso`;
   - sets Responsys to sign in through the platform (`AUTH_MODE=oidc`, `OIDC_ISSUER_URL=<platform>/sso`, `OIDC_CLIENT_ID=responsys-v17`, `OIDC_CLIENT_SECRET=…`);
   - writes `RESPONSYS_URL` (Responsys's address) and the same secret (`RESPONSYS_SSO_SECRET`) into the platform's `.env`;
   - never prints the secret.
2. Restart both apps: press **Ctrl+C** in each terminal, then run `npm run dev` in each folder.
3. In the platform, open **Provider console** and make sure the company has **Oracle Responsys** ticked. Use **Check Responsys** to confirm it is running with single sign-on. (A company-specific Responsys address can still be set through the API, `PATCH /api/provider/companies/:id` with `responsysUrl`; the screen no longer shows this field.)
4. Go to that company's home page and click **Oracle Responsys**.

## No separate login, no setup screens

When the platform runs Responsys itself, a person who opens Responsys lands straight on their company's account Summary (Endeavour Group → *Endeavour Group*, Amil Dental → *Amil*). Right after single sign-on, the platform prepares their Responsys session through Responsys's **own public API**, exactly as if someone had clicked the same buttons (`server/responsys-link.ts`):

1. **Workspace:** the company's Responsys workspace, created once and named after the company, then reused (its id is stored on the platform company). It is owned by the company's **platform service identity** (`platform-service-<id>@platform.invalid`), which the platform signs in to Responsys server-side through the same single sign-on. Because the service owns the workspace, any colleague with Responsys access gets in directly; nobody waits for an administrator to open it first, and no "not a member" message is shown.
2. **Members:** the service adds every company member whose access includes Responsys with the matching role (administrator → owner, analyst → analyst, viewer → viewer). Nobody is removed; people without access cannot sign in anyway.
3. **Business account:** the company's account, created once from its branding (`responsysAccount`, timezone, currency, website). For Endeavour Group this is the *Endeavour Group* account (Endeavour Group content and website); an account created earlier as *Endeavour Group - DM* is renamed once and keeps its data.
4. **Landing:** the browser is sent to `/?account=<id>&tab=briefing`.
5. **Display:** pages shown inside the platform get one display rule (`EMBED_CSS` in `server/responsys-gateway.ts`) that hides Responsys's own account button at the top right, because the platform already chose the company and account. A small script added by the gateway (`embedScript`) keeps the sign-in inside the platform page (it retries single sign-on once if the Responsys session has expired) and, inside the platform, hides Responsys's own dark top bar: its tabs (Summary, AI Simulator, Analyze Campaign, Compare Campaigns, Ask AI) appear in the platform's bar next to the client logo, like the other applications, and open the same Responsys pages. Opened in its own tab, Responsys keeps its own bar. If the browser blocks the sign-in cookie inside the page, the platform offers **Open Responsys in a new tab**. No Responsys file is changed.

Every step is best-effort and never changes Responsys code or writes to its database directly. If a step cannot be done (for example a member not yet added), Responsys shows its own screen for that step.

**To undo**, run the same command with `--undo` at the end. It restores Responsys's previous settings and turns platform single sign-on off.

**If you change the platform port.** The platform's address is read from `APP_ORIGIN` in its `.env`. If you change the platform's port later (for example to 3005), run the link command again.

## Several companies

- **One Responsys for everyone (simplest):** set `RESPONSYS_URL` once. Each company works in its own Responsys workspace.
- **One Responsys per company:** in the Provider console, set each company's own Responsys address. The platform refuses to sign a user in to any other company's Responsys.

## Production notes

- Use HTTPS addresses for both apps. Production refuses `http://` Responsys addresses.
- Platform users must sign in through your organization's identity provider (OIDC with a verified email). Only then does the platform vouch for the email to Responsys.
- Store `RESPONSYS_SSO_SECRET` and Responsys's `OIDC_CLIENT_SECRET` in your secret manager, never in files you share.
- Responsys sessions last as long as Responsys's `SESSION_TTL_HOURS` (default 12 hours). Removing Responsys from a subscription blocks new sign-ins immediately. It does not end a Responsys session that is already open.

## Verification done

| Check | Result |
|---|---|
| Contract test (`tests/sso.test.ts`) | Passes. Uses `openid-client` 6.8.8, the same library and version as Responsys, exactly as Responsys calls it. Covers discovery, sign-in, one-time code, wrong secret, wrong PKCE verifier, unsubscribed company, unregistered address, signed-out user, and a subscription removed mid-sign-in. |
| Live local test with the real, unmodified Responsys | Passes (Responsys on PostgreSQL 16, platform on embedded PostgreSQL). A company with Responsys opened Responsys signed in as the platform user; a company without it was refused. |
| Live local test with the supplied Windows release (unchanged) | Passes on Linux with the same code: the platform started it, signed in through `/sso`, and the owner and an analyst of the same company both landed straight on the *Endeavour Group - DM* Summary with no setup screens. The Windows `.exe` runtime itself was not run here (no Windows machine in the test environment). |
| Deployed or production test | Not done. |


## Changes to the supplied Responsys (2026-12-07, updated 2026-12-08)

Requested: campaign content must follow the client, as it already did for Amil. The supplied release had Amil Dental templates (copy, purple/cyan look, photos, website offers) and only a neutral navy template for every other account. An Endeavour pack was added in the same style. On 2026-12-08, at the user's request, its content changed from Dan Murphy's to **Endeavour Group** (endeavourgroup.com.au): news, brands, about us, responsibility and sustainability, careers, investors and reports. Amil behaviour is unchanged.

| File | Change |
|---|---|
| `shared/business/accounts.ts` | Adds the *Endeavour Group* business (`https://www.endeavourgroup.com.au/`, Australia/Sydney, AUD). The supplied *Endeavour Group - DM* entry is kept as it was. |
| `shared/scenario/journeys.ts` | Business type `liquor` (internal name kept so saved journeys still load) with Endeavour Group journeys for all eight strategies; links `EG_NEWS`, `EG_BRANDS`, `EG_ABOUT`, `EG_RESPONSIBILITY`, `EG_CAREERS`, `EG_HOME`; audiences opted in and age-verified (18+). |
| `src/content/journeyTemplates.ts` | Endeavour Group email copy, eyebrow, bullets and legal line (responsible service of alcohol, under-18 law). |
| `src/content/packs.ts` | Pack `endeavour_business`: Endeavour Group templates, SMS and push with opt-out, Endeavour Group wordmark; chosen for the *Endeavour Group* account (and the earlier *Endeavour Group - DM*) or an `endeavourgroup.com.au` website. |
| `src/utils/rplEngine.ts`, `src/components/JourneyCampaigns.tsx` | Themes `green` and `gold` now use Endeavour Group navy and teal; template card header in navy. |
| `src/data/amilTemplates.ts`, `shared/contracts/drafts.ts`, `src/components/WhatIfSimulator.tsx` | Unchanged since 2026-12-07 (theme names and business type). |
| `tests/unit/journeys.test.ts`, `tests/unit/business-playbooks.test.ts` | Expect the Endeavour Group pack and website, and no Dan Murphy's wording. |

Platform side: the Endeavour Group client template now names the Responsys account *Endeavour Group*. A company linked earlier to *Endeavour Group - DM* has that account renamed once (same account, so its uploads, drafts and scenarios stay), and its website set to endeavourgroup.com.au.

Endeavour Group templates use the brand colours instead of photos: stock photos could not be verified in the build environment. Add approved images from Endeavour's own image library in the campaign builder.

### Other accounts and the Period dates (2026-12-08, at the user's request)

Requested: an account added as *Other account* must get content in its own name, and the dates must visibly change. Amil and Endeavour Group content is unchanged.

| File | Change |
|---|---|
| `shared/scenario/journeys.ts` | `journeyFor` takes the account name; general journeys use it in names and subjects (e.g. "Discover What Harbour Insurance Offers"). Without a name the supplied wording is kept. |
| `src/content/journeyTemplates.ts` | General drafts: the account name as eyebrow, intro and bullets pointing to the account's own website, account name in the legal line. |
| `src/content/packs.ts` | General accounts get the starter pack with these named drafts (same template ids, so saved journeys still load). |
| `src/components/WhatIfSimulator.tsx` | Passes the account name to the journey. |
| `src/App.tsx`, `src/components/Header.tsx` | With a preset period (Last 60 days, ...) the From/To boxes show the dates the report really covers, instead of the whole file's dates. |
| `tests/unit/journeys.test.ts` | Expects the named general journeys. |

Platform side: the platform reads the official website of an *Other account* for its logo, which is shown in the Responsys header like the Endeavour Group logo.

Display rule (platform side, no file change): the account button at the top right of Responsys is hidden inside the platform, because the platform has already chosen the client and account.

### Other accounts follow their website: colours, logo, industry and strategies (2026-12-08, at the user's request)

Requested: for an *Other account* (for example Harbour Insurance) the campaign content, email background, messages and marketing strategies must all change to match that account. Amil and Endeavour Group content is unchanged.

The platform reads the account's official website (logo, colours, description, main pages and the industry it describes) and stores it on the Responsys account as `brand.profile`. Responsys then uses it:

| File | Change |
|---|---|
| `shared/business/industry.ts` (new) | Industry profiles (insurance, banking, retail, telco, health, education, travel, energy, software, general): journey names, calls to action, guide steps, legal line, strategies and sample names. Identical copy of the platform's `shared/industry.ts` (a platform test checks this). |
| `server/modules/identity/routes.ts` | Accounts accept an optional `brand.profile` (industry, primary and accent colour, logo as HTTPS or image data up to 300 KB, description up to 600 characters, up to 8 HTTPS pages). Strictly validated. |
| `src/lib/types.ts`, `src/lib/queries.ts` | Types for the profile and for strategies written for an industry. |
| `shared/scenario/journeys.ts` | General journeys use the industry's names and call to action (e.g. "Finish Your Harbour Insurance Quote", "Return to your quote"). Without a profile, the earlier named wording is kept. |
| `src/content/journeyTemplates.ts` | General drafts: the website's own description as the opening line, the industry's guide steps and legal line (e.g. the Product Disclosure Statement line for insurance). |
| `src/content/brand.ts`, `src/content/packs.ts` | The brand kit takes the website's colours (darkened if needed so white text stays readable, WCAG AA) and logo; the domain comes from the official website. Amil and Endeavour Group kits are unchanged. |
| `src/utils/rplEngine.ts` | Emails for these accounts use the brand colours for the hero background, buttons and links, and show the logo in the header instead of the text wordmark. |
| `src/components/JourneyCampaigns.tsx` | Template cards use the account's colours. |
| `src/components/WhatIfSimulator.tsx` | Passes the industry to the journey; the strategy note names the account and its industry. |
| `server/modules/insights/routes.ts`, `business-strategies.ts`, `summary.ts` | The profile is added as a cited business fact; without AI, the simulator proposes the industry's strategies (e.g. "Quote-to-Policy Conversion", "Renewal Retention") with report evidence. |
| `tests/unit/journeys.test.ts`, `tests/unit/industry-strategies.test.ts` (new) | Industry journeys, drafts, colours, logo and strategies. |

Platform side: `server/responsys-link.ts` sends the profile when the account is opened and updates it whenever the website is read again (the account's uploads, drafts and scenarios stay).

### Products and offers from the company's online shop (2026-12-09, at the user's request)

Requested: connect the client's online shop feed and use its products and offers in every app, Responsys included. Amil and Endeavour Group content is unchanged.

The platform reads the shop feed (Google Merchant XML, Shopify store, CSV or JSON) and the offers published on the official website. When the account is opened, it adds `brand.profile.shop` to the Responsys account: up to 12 in-stock products (biggest savings first; name, link, image, price, sale price, currency, category) and up to 4 website offers, copied word for word, with the time they were checked.

| File | Change |
|---|---|
| `shared/contracts/drafts.ts` | Email content may hold up to 6 shop products (`products`, `productsTitle`, `productsCheckedAt`). Product links and images must be HTTPS. Local validation checks product links against the allowed link domains and warns when prices were checked more than a day ago. |
| `server/modules/identity/routes.ts` | The account profile accepts an optional, strictly validated `shop` (products and offers). |
| `src/lib/types.ts`, `src/data/amilTemplates.ts` | Types for the shop and for products in an email. |
| `src/utils/rplEngine.ts` | A product grid (image, name, sale and list price, "Save N%", "Shop now") under the highlight box, with the line "Prices and availability as listed on {shop} on {date}; they may change." Nothing is shown without products. |
| `src/components/CampaignBuilder.tsx` | A "Products & offers from the shop" panel in the email editor: biggest savings or featured products (2, 3, 4 or 6), a heading, and one click to use a website offer in the "Website offer" highlight box. |
| `tests/unit/shop-products.test.ts` (new) | Product cards, prices, dates, HTTPS-only links and validation warnings. |

Platform side: `server/responsys-link.ts` sends the shop with the profile; `GET /api/catalog/responsys.csv` downloads the whole catalogue as a Responsys supplemental table (`PRODUCT_CATALOG.csv`) for teams that build product recommendations in Responsys itself.

### Website plan cards in the AI Simulator (2026-12-09, at the user's request)

Requested: in AI Simulator step 5 ("Recommended Campaigns & Templates"), the website-offer choice should work like the newer Responsys version shown by the team lead, with the plans published on the official website as cards in the email. Example: Amil Dental's home page lists three consumer plans (Dental Bronze Doc PF, Dental Prata Clareia PF, Dental Ouro Orto PF, from R$42,42, R$75,65 and R$111,77 por mês/vida).

The website reader finds the visible plan listing on an Oracle Commerce home page (the consumer listing first), reads its plans, and copies each plan's name, coverage line, benefits, number of procedures, lowest published card price per month and payment lines, with the labels the site itself prints ("a partir de", "por mês/vida", "Encontre seu dentista", …). Nothing is translated or invented; without a readable plan listing, nothing changes.

The offer dropdown now offers: *Keep this campaign without an offer*, *Website plan cards (N)*, *All eligible website offers (N)*, and each offer on its own. Member-only offers stay listed but disabled for inactive prospects (Re-engagement). After the "I checked the official terms…" box is ticked, both email layouts show the plan cards; each card's button opens the official plan page, and `WEBSITE_OFFER` maps to the first plan's page.

| File | Change |
|---|---|
| `shared/business/offers.ts` | An offer may carry a `plan` (coverage, benefits, procedures, price and labels, payment lines, price band). New `offersForChoice` for the plan-cards and all-eligible choices. |
| `server/modules/insights/business-offers.ts` | New `planListing` (finds the plan listing, its labels and the site currency) and `planOffers` (plan cards from the listing's products; same-site HTTPS links only; inactive and unreadable plans skipped). |
| `server/modules/insights/business.ts` | Reads the plan listing during website research; plan cards are listed before other offers. |
| `shared/contracts/drafts.ts`, `src/data/amilTemplates.ts` | Email content may hold up to 6 plan cards (`planCards`, `planCardsCheckedAt`). |
| `shared/scenario/journeys.ts` | A saved journey may keep all chosen offers (`websiteOffers`). |
| `src/content/journeyTemplates.ts` | New `withWebsiteOffers`: plan cards and other offers together; `withWebsiteOffer` keeps working for one offer. |
| `src/utils/rplEngine.ts` | Plan-card block in the email, with the line "Lowest published prices as listed on {site} on {date}. Check conditions, waiting periods and availability on the official website." |
| `src/components/WebsiteOfferPicker.tsx`, `src/components/WhatIfSimulator.tsx`, `src/components/CampaignBuilder.tsx` | The new dropdown choices, the selected offers' text, and the offer count in the campaign builder. |
| `tests/unit/website-plans.test.ts` (new), `tests/unit/journeys.test.ts` | Plan listing, prices, choices, member-only exclusion and email output; the example account name in the journey test is now Harbour Insurance. |

Also requested: the example name "Suncorp" is no longer shown anywhere (the *Other account* name box now says "e.g. your client's company name"). Any company can still be added as an Other account.

### Website plans and products for all accounts (2026-12-09, Final-20, at the user's request)

Requested: the plan cards should work for every account and listing the website publishes, and the email should change with the chosen cards.

What changed in the AI Simulator, step 5:

1. **Every plan listing is read.** On Amil Dental the website shows two listings: *Para você, CPF* (personal plans, price per month per person) and *Para sua empresa, CNPJ* (business plans, monthly price per person with the price for each group size, e.g. "2 a 29 pessoas: R$26,90"). Each listing becomes its own choice: *Website plan cards: Para você, CPF (3)* and *Website plan cards: Para sua empresa, CNPJ (n)*.
2. **Other accounts get product cards.** When a website publishes products with prices (structured product data, or a Shopify store's product list), they become *Website product cards (n)*, with the published price and, for a sale, the "Was" price. The email button reads "View these products".
3. **More strategies may use an offer.** Welcome, Re-engagement, Revenue, Win-back, Engagement, Cart and Retention. Prospect strategies never get member-only offers. Retention (current members) gets member offers only, not plans to buy.
4. **Summary line.** The Summary shows "Send relevant offers to the right audience": how many published plan cards were found, in which listings, the member-only benefits, and the next step (add them in AI Simulator step 5).
5. **Footnote** under the cards: "Prices as published on {site} on {date}. Check conditions, eligibility and availability on the official website."

Prices, names and labels are always copied from the website with the date they were read. An offer older than 24 hours must be refreshed. Endeavour Group: no prices or drink offers are used (alcohol marketing rules).

| File | Change |
|---|---|
| `shared/business/commerce-plans.ts` (new) | Reads every visible Oracle Commerce plan listing (its labels, price divisor, payment lines, group-size prices) and the member benefits. No other imports; the platform keeps an identical copy. |
| `server/modules/insights/business-offers.ts` | `planOffers` now uses the shared reader and keeps the listing name; new `productOffers` (structured product data and Shopify products). |
| `server/modules/insights/business.ts` | Reads all plan listings and published products during website research. |
| `shared/business/offers.ts` | Listing name on each plan (`group`), `planGroups`, more offer strategies, member rules for prospects and Retention. |
| `src/components/WebsiteOfferPicker.tsx`, `src/components/WhatIfSimulator.tsx` | One choice per listing; the price next to each offer; clearer reasons when an offer is excluded. |
| `src/content/journeyTemplates.ts`, `src/utils/rplEngine.ts` | "View these products" button for product cards; new footnote wording. |
| `src/components/AiSummary.tsx` | The website offers summary block. |
| `tests/unit/website-plans.test.ts` | Personal and business listings, group-size prices, choices per listing, member rules, product cards. |

### Website page cards for every account (2026-12-09, Final-21, at the user's request)

Requested: step 5 showed only "Keep this campaign without an offer" for Endeavour Group and other accounts, while Amil Dental showed many choices. Every account should get useful choices from its own website.

Why it happened: the reader only found plans with prices, products with prices and promotion blocks. Company websites such as Endeavour Group publish none of these, so the list was empty.

What changed in the AI Simulator, step 5:

1. **Page cards from the website's own links.** The home page's links are read for three kinds of cards: *Website news cards: latest articles* (news or blog articles), *Website brand cards* (`/brand/...` pages) and *Website page cards: key pages* (main menu pages, not contact, careers, privacy, terms, log-in, investor or about pages). Up to 6 news, 8 brands and 6 pages are checked.
2. **Only pages that really open.** Each page is opened. A link that redirects to the home page is dropped (on 9 Dec 2026 eight of the nine Endeavour brand links redirect to the home page, so only *Fulfilled by Endeavour* is kept). The card uses the page's own title and description; a page with no description of its own is left out.
3. **No prices, no invented text.** Cards have a title, the page description and a "Read more" (news) or "Learn more" button (Portuguese and Spanish sites get "Leia mais"/"Saiba mais" and "Leer más"/"Más información"). The email footnote reads "Content as published on {site} on {date}. See the official website for full and current details." The call-to-action reads "Read the latest news", "Explore our brands" or "Find out more".
4. **Each choice is labelled** "News:", "Brand:" or "Page:" in the dropdown, and the Summary says how many page cards the website has.
5. **Sites that refuse unknown readers** (HTTP 403) are read once more with a browser-style client name, as the platform's own website reader already does.

Endeavour Group on 9 Dec 2026: 11 choices (4 news articles, 1 brand, 1 page, plus the group choices). Amil Dental is unchanged: the same 14 choices as before. Websites built only with JavaScript (no readable links in the page) still show no cards.

| File | Change |
|---|---|
| `server/modules/insights/business-offers.ts` | New `pageCandidates` and `pageCards`. |
| `server/modules/insights/business.ts` | Opens the candidate pages (10 seconds at most), adds the cards; one retry as a browser on HTTP 403; up to 28 offers kept. |
| `shared/business/offers.ts` | Choice labels for news, brand and page cards; `isPageCard`. |
| `src/components/WebsiteOfferPicker.tsx` | "News:", "Brand:", "Page:" labels; "View official page"; card button note. |
| `src/content/journeyTemplates.ts`, `src/utils/rplEngine.ts` | Cards without prices: no price area, arrow button, content footnote, matching call-to-action and legal line. |
| `src/components/AiSummary.tsx` | Page cards in the website offers summary. |
| `tests/unit/website-pages.test.ts` (new) | Link selection, redirect and duplicate rules, labels, email output. |

### Working buttons in the email preview (2026-12-09, Final-23, at the user's request)

Requested: in the Responsys email preview the buttons ("Explore our brands", "Read the latest news", "Find out more") did nothing, for every account.

Why it happened: Responsys links are link-table names (`${clickthrough('WEBSITE_OFFER')}`). In Responsys the link table turns them into real addresses; the preview had no link table, so every button pointed to `#WEBSITE_OFFER` and went nowhere.

What changed (preview only; the exported RPL and the link table are unchanged):

1. **A link for each link-table name in the preview.** `WEBSITE_OFFER` opens the first official page of the website cards in the email (or the published offer named in the legal line); every other name opens the account's official website.
2. **Opens in a new tab**, safely (`noopener`), only for `https://` addresses, and only in the read-only preview, not while editing. Hovering a button says "Opens … (preview; in Responsys the link table decides)".

| File | Change |
|---|---|
| `src/utils/rplEngine.ts` | `RenderOptions.linkFor`; new `previewLinkFor(email, brand)`. |
| `src/components/TemplatePreviews.tsx` | Click on an `https` link in the preview opens it in a new tab; link title. |
| `src/components/JourneyCampaigns.tsx`, `src/components/CampaignBuilder.tsx` | Pass `previewLinkFor` to the preview. |
| `tests/unit/website-pages.test.ts` | Preview link tests. |

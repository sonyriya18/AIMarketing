# CX Marketing AI Intelligence & Activation Hub: start here (Windows)

One platform, four applications, one sign-in:

| Application | What it is for |
|---|---|
| **Oracle Responsys** | Responsys Campaign Intelligence (its own screens, calculations and AI). Opens inside the platform with the same sign-in, straight into the client's account. Campaign emails follow the client: Amil Dental copy, colours and website offers for Amil; Endeavour Group copy, navy brand, endeavourgroup.com.au links and 18+ responsible-service wording for Endeavour Group. |
| **Oracle Eloqua** | Campaigns, emails, nurture programs, forms, engagement, plus campaign and content recommendations. Email Builder in the client's brand (logo, colours, website, legal line) with **Refine with AI**, and a **Nurture Program Builder**: AI designs a multi-step program (emails, waits, engagement decisions) in the client's voice, projected from your measured rates (opens, clicks, form submissions, MQLs); edit any step and save it for review. |
| **Oracle Unity** | Customer profiles, data quality, audiences, identity links, consent, plus fix-it recommendations. Audience Builder with client-specific AI audience ideas, and an **Activation plan** for any audience: who can really be reached by email or SMS, which destinations they fit, what blocks the rest (missing fields, denied, expired or missing consent, unlinked identities) and AI next steps. |
| **Oracle Infinity** | Website and app behaviour, journeys, conversions, drop-off, tracking quality, plus improvement recommendations. Journey Flow with "Improve this journey with AI", and **Journey What-If**: the measured funnel from events; raise any step and see projected conversions, with page evidence and AI fix suggestions per step. |

Clients included as templates: **Endeavour Group** and **Amil Dental** (logo, official website, facts with sources, marketing rules the AI follows, timezone and currency). Add any other business with **Other account**.

---

## 1. Extract (once)

1. Make a folder, for example `C:\Apps`.
2. Right-click `Oracle-AI-Platform-Final.zip` → **Extract All** → choose `C:\Apps`.
3. You now have `C:\Apps\Oracle-AI-Platform-Final\oracle-ai-platform\` with `1-SETUP.cmd`, `2-START.cmd` and `3-CHECK-AI.cmd` inside. Open **that** `oracle-ai-platform` folder in VS Code.
4. `2-START.cmd` prints the release on its first line (see `VERSION.txt`), so you can check you are running this version.

Nothing else needs to be installed. Node.js 24 and PostgreSQL 16 are included in `responsys\runtime`.

> **Updating from v7?** Copy two things from your old v7 `oracle-ai-platform` folder into the new one: the `.data` folder (your companies, users and uploads) and the `.env` file (your settings and AI key). The new version upgrades the data automatically and only adds the new branding column. Nothing is deleted. Keep the old folder as a backup until you have checked everything.

## 2. Set up (once): double-click `1-SETUP.cmd`

It:
1. checks that every part was extracted;
2. creates the private Responsys database (inside `responsys\.local`) with Responsys's own `Setup.ps1`;
3. creates the platform settings file `.env` (or keeps yours);
4. asks for your **OpenAI key**: paste with **right-click**, then press Enter. Then type the **model ID**. Press Enter alone to keep what is already set.

The key is saved only in the platform `.env`. Responsys receives the same key when the platform starts it.

## 3. Start: double-click `2-START.cmd`

- Keep the window open. Closing it stops the apps.
- The browser opens **http://localhost:3006** when it is ready.
- Responsys opens inside the platform at http://responsys.localhost:3006 with the same sign-in.
- Optional: to stop the Responsys database too, run `responsys\Stop-Database.cmd`.

## 4. First use

1. Sign in with your work email. Locally the first person to sign in becomes the **platform administrator**.
2. **Choose your account** appears:
   - **Amil Dental** or **Endeavour Group**: the first time, tick **which applications this account uses** (for example Responsys and Unity for one client, Eloqua and Infinity for another), then **Save and continue**. Only those applications open for the account. Each ticked application has its own optional **From** and **Until** dates, the same as in **Client companies and subscriptions** (leave them empty to start now with no end date; dates are in UTC).
   - **Other account**: enter the account name, official website, timezone and currency, tick its applications, then **Save and continue**.
     The platform reads the official website (a few seconds) for the **logo, brand colour, main pages and business facts**. Eloqua, Unity, Infinity and Responsys then use the account's own name, pages and colours in their sample content, emails and journeys. If the website cannot be read (for example it blocks automated readers, or the PC is offline), open **Provider console → Branding & links** to add the logo and details, then press **Read website again** to retry. Accounts added earlier with a website are read automatically the next time the platform starts.
     It also works out the **industry** from what the website says (insurance, banking, retail, telco, health, education, travel, energy, software, or general). Everything then follows the account: email colours and logo (Responsys and Eloqua), campaign and journey names, email wording and legal line, sample campaigns and audiences, and the **Marketing strategies for <account>** on each Summary and in the Responsys AI Simulator. If the industry is wrong, change it in **Provider console → Branding & links → Industry**.
   - Next time, the same screen lists your accounts with their applications as badges; pick one and **Continue to applications**. Use **Switch account** in the header to change client at any time.
   - To add or remove an application later: **Client companies and subscriptions → Change subscription** (platform administrators).
3. **Products & offers** (on the account's home page, under the application cards): connect the client's online shop.
   - Paste the shop's product feed address (Google Merchant feed, Shopify store, CSV or JSON) and press **Connect feed**, or press **Try the Shopify store at …** if the client's website is a Shopify shop, or **Upload product file** with a feed file exported from the shop.
   - The platform also reads the **offers on the official website's home page** (for example "Summer sale – save up to 30%…"), word for word.
   - Prices and offers are never invented: every product and offer shows when it was checked. Press **Refresh** before sending an email if the prices are more than a day old.
   - Then: **Eloqua Email Builder** → *Start from* **Picked for you – products & offers from the shop**, or add **Products from the shop** / **Website offer** blocks; **Unity Audience Builder** → *Product-interest audiences*; **Infinity Analyze Journey** → *Product pages* (load the sample data after connecting the shop so the sample uses real product pages); **Responsys** email editor → *Products & offers from the shop*; **For Responsys** downloads the catalogue as a Responsys supplemental table file.
4. In **Provider console**, use **Branding & links** on the company to change logos, colours, websites or rules, or to add the client's own Oracle login addresses.
5. Use **Workspace settings** to add members. For each person choose a role (viewer, analyst or administrator) and which applications they may open. People see only the applications that are both in the company's subscription and in their own list.
6. Open an application:
   - **Eloqua, Unity, Infinity:** go to **Data & connections**, add a source account (timezone and currency follow the client, e.g. Sydney/AUD for Endeavour Group), and upload exports. **Load sample data** loads clearly labelled synthetic data in the client's own terms (Endeavour Group news, subscriber and partner campaigns, audiences and endeavourgroup.com.au pages for Endeavour Group; dental-plan campaigns and plan pages for Amil Dental). The Summary updates by itself after new data. Then use Summary, Analyze, Compare, AI Simulator, Ask AI (with client-specific starting questions), the builders, drafts, reports and follow-up.
   - **Eloqua Email Builder:** choose a client email and **Brand kit** (Endeavour Group; Amil Dental). Emails use the brand's website look, and every button or column links to the specific page it talks about, chosen by name from the client's page list (for example *Endeavour Group – our brands*, *Plan – Dental Ouro Orto*). Add **2 columns** or **Bullet list** modules yourself, or ask **Refine with AI** (for example "Add a 2-column module linking our brands and careers"); layout requests work even without an AI key.
   - **Responsys:** opens like the others, with no separate login and no setup screens: the platform signs you in and opens the company's business account directly (*Amil* for Amil Dental, *Endeavour Group* for Endeavour Group), in the same bar and style as the other applications (client logo, Summary, AI Simulator, Analyze Campaign, Compare Campaigns, Ask AI). Every member with Responsys access gets in directly. If your browser blocks the sign-in inside the page, use **Open Responsys in a new tab**. For live data use **Data & connections / Manage connection** with `responsys\config\responsys-credentials.json` (see `responsys\INSTALL-WINDOWS.txt`).

## 5. Check ChatGPT: double-click `3-CHECK-AI.cmd`

It shows whether the OpenAI key and model work from this PC, using the same proxy and certificate settings as `2-START.cmd`.

---

## Still needs your configuration

| Item | Where | Status |
|---|---|---|
| OpenAI key and model (with credit on the account) | `1-SETUP.cmd` | Without them, answers are rule-based and labelled as such. |
| The client's own Oracle login addresses (Responsys, Eloqua, Unity, Infinity) | Provider console → Branding & links | Not set: shown as "client login address not configured". We do not know Endeavour's tenant addresses. |
| Live Oracle connections (Eloqua, Unity, Infinity APIs) | Each app → Data & connections | **Not verified against a live Oracle tenant.** Uploads of exports work and are tested. Approved hosts go in `OUTBOUND_HOSTS` in `.env`. |
| Responsys API credentials | `responsys\config\responsys-credentials.json` | Blank in the package. Fill them in yourself and keep the file private. |
| Changes in Oracle systems | All apps | The platform only prepares drafts and actions. Nothing is published to Oracle without a person's approval. |
| Production sign-in (company single sign-on) and managed database | `docs/GO_LIVE_CHECKLIST.md` | Local email sign-in is for development only. |

## If something goes wrong

| Message | What to do |
|---|---|
| "These folders are missing" | Some parts were not extracted into the same folder. Extract them all again with **Yes to all**. |
| "Setup is not finished" | Double-click `1-SETUP.cmd`. |
| Responsys says the database is not running | Run `1-SETUP.cmd` again. Check `responsys\.local\postgres.log`. |
| Port 3006 in use | Close the other `2-START.cmd` window, or restart the PC. |
| ChatGPT not answering | Run `3-CHECK-AI.cmd`. On an office network, ask IT for the proxy and set `HTTPS_PROXY=` in `.env`. |

## Back up

Back up, while the apps are stopped: `.data`, `.env`, `responsys\.local`, `responsys\.env.local`, `responsys\config` and `responsys\var`. Never share `.env` or the credentials file. They contain secrets.

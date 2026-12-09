# Screen guide: every tab and what to say

This guide covers every tab, every button group and every word on screen that someone may ask about. For each one it says what it does, why it is there and one line you can say. Example numbers come from the synthetic sample data: in the call, say "for example".

---

## 1. How the screen is organised

Every app (Eloqua, Unity, Infinity) has the same layout, so once the team knows one app, they know all three.

| Where | What it is |
|---|---|
| Top bar | Account name and logo, "Switch account", your email and role. |
| App picker (left) | Moves between the apps this account has: an account can have all four, or only two or three. |
| Main tabs (the 6 tabs) | Summary, AI Simulator, Analyze, Compare, Builder, Ask AI. |
| Source account + Data snapshot | Which Oracle environment (e.g. production) and which data version you are looking at. |
| Data & connections button | Where data comes in: uploads, Oracle connections, versions, settings. |
| Follow-up button | Where work goes out: action plans, drafts, investigations, reports, notifications. |
| Oracle docs | Opens the official Oracle documentation for that app. |

Say this: "Data comes in on the right through Data & connections, the six tabs turn it into insight and plans, and Follow-up is where the work goes out to the team."

---

## 2. The six main tabs

The names change per app so each one speaks its own language.

| Tab | Eloqua | Unity | Infinity |
|---|---|---|---|
| 1. Summary | Summary | Summary | Summary |
| 2. AI Simulator | Pipeline planner | Reach planner | Conversion planner |
| 3. Analyze | Analyze Campaign / Nurture | Analyze Data / Audience | Analyze Journey |
| 4. Compare | Compare Campaigns | Compare Audiences | Compare Journeys / Cohorts |
| 5. Builder | Email Builder | Audience Builder | Journey Flow |
| 6. Ask AI | Ask Eloqua AI | Ask Unity AI | Ask Infinity AI |

### 2.1 Summary

What it does: the health check of the latest data. It shows the headline numbers, what needs attention first, and why.

Why: a manager opens one page and knows in one minute what is good, what is wrong and what to do next.

Inside the Summary there is a row of topic tabs (this is the "5–6 tabs" on the Summary page):

| App | Summary topic tabs |
|---|---|
| Eloqua | Overview · Campaigns · Leads · Sales · Events · Website · Nurture & assets · Data & definitions |
| Unity | Overview · Customers · Data quality · Consent · Audiences · Jobs · Data & definitions |
| Infinity | Overview · Website · Traffic · Journeys · Tracking · Data & definitions |

- **Overview**: up to eight headline cards, "What matters in this data" (AI insights written from the numbers), the top recommendations, and, for an added account, marketing strategies built from its website.
- **Each topic tab** (e.g. Leads): the charts and checks for that topic only. The small number on a tab is how many findings it has.
- **Data & definitions**: how every number is calculated (formula, grain, source records). "Unavailable" means the data was not supplied: it is never shown as zero.
- **Finding cards**: each one says Observed (the fact), Why it matters, Next step, and how to measure success. Buttons: Investigate, Draft, Ask AI, Useful / Dismiss.

Say this: "Overview tells you what is important; the topic tabs let each specialist go deeper in their own area."

### 2.2 AI Simulator (new: a different planner in each app)

See section 6. In short: Eloqua plans pipeline, Unity plans reach, Infinity plans conversions. Responsys plans a full campaign.

### 2.3 Analyze

What it does: opens one item and shows everything about it.
- Eloqua: one campaign or nurture: sends, opens, clicks, forms, leads, opportunities, its emails, and the **Campaign preview** (the real email, now in the client's colours with its logo).
- Unity: one audience: who is in it, who is ready for its destination, and what blocks the rest.
- Infinity: one journey: each step, where people drop off, and "Pages to look at first".

Say this: "Summary is the whole picture; Analyze is the deep dive into one campaign, audience or journey."

### 2.4 Compare

What it does: puts 2–4 items side by side, with the same definitions, and says whether the difference is real.

Why: teams often call a winner on numbers that are too small. The platform checks first.

Say this: "It compares like with like, and refuses to call a winner when the sample is too small."

### 2.5 Builder

- **Eloqua – Email Builder**: builds an email in the client's brand from content blocks (hero, text, website cards, button), with checks (subject length, links, unsubscribe, legal line). It also holds the **Nurture Program Builder**: a multi-step program with timing and emails.
- **Unity – Audience Builder**: builds an audience from conditions, counts the people, plans activation, and has **Customer profile** (one person across systems) and **Identity flow** (how records join into one person).
- **Infinity – Journey Flow**: the visitor journey as a diagram, plus **Journey What-If** (change a step and see the effect).

### 2.6 Ask AI

What it does: answers questions about this data in plain English. Every answer cites the numbers it used; if the data cannot answer, it says so instead of guessing.

Say this: "It is a colleague who has read the whole report and always shows the evidence."

---

## 3. Data & connections: each item explained

| Item | What it does | Why it matters |
|---|---|---|
| Source account | One Oracle instance or environment (e.g. Eloqua production). Data from production and test never mix. | Keeps environments separate and safe. |
| Upload exports | Add CSV/JSON/Excel exports from Oracle (e.g. campaigns + metrics + activities). The batch is checked together and saved as one snapshot. | Works on day one, before any API access is approved. |
| Load sample data | Loads clearly synthetic demo data in the client's own business words (local demo only). | Lets us demo safely without customer data. |
| Oracle connections | Configures the API connection to Oracle (credentials stored encrypted). States: configured → connectivity-tested → sample-reconciled → production-validated. | Honest status: a successful test does not mean the data is complete. |
| Synchronization jobs | The history of each sync run: when, how many records, success or error. | Shows if data is fresh and if a sync failed. |
| Dataset versions | Every import or sync is a fixed snapshot. You can activate an older one. | Saved reports never change when new data arrives: full audit trail. |
| Scheduled assessment | Runs the assessment on a schedule and creates a digest and notifications inside the platform. | Weekly review without anyone pressing a button. No email or Slack is sent. |
| Approved playbooks | Company guidance (text or Markdown) the AI may cite, after a reviewer approves it. | AI follows the client's own rules; uploaded text is treated as data, never as instructions. |
| Assessment policy | Thresholds and definitions, e.g. "bounce rate above 5% is high", minimum sends to compare. | The client decides what "good" means; it never changes Oracle settings. |
| Company branding and members (admin) | Logo, colours, which apps the company has, who can see what (admin, analyst, viewer). | Access control and per-account apps. |

Say this: "Data & connections is the engine room: what came in, when, how fresh it is, and the rules we judge it by."

---

## 4. Follow-up: each tab explained

| Tab | What it does | Example |
|---|---|---|
| Action plans | A finding becomes a task with an owner, due date and success measure. | "Fix bounce rate on the dental Q&A invite: owner Ana, by Friday, target under 3%." |
| Drafts | Anything prepared for review: audience definitions, nurture programs, emails, briefs. Versioned, with approval. | The Unity audience you saved in Audience Builder lands here. |
| Investigations | A finding to dig into: hypotheses and checks, each marked open / confirmed / rejected. | "Why did clicks drop? Check: subject change, send time, list source." |
| Reports | Saved, fixed reports (e.g. "Eloqua weekly review") to share. | Exported for the Monday meeting. |
| Notifications | Alerts: stale data, failed syncs, new high findings, scheduled digests. | "Unity data is 42 days old." |

Say this: "Insight is only useful when someone acts on it. Follow-up is where findings become owned work."

---

## 5. Eloqua words people will ask about

### 5.1 Are MQLs, opportunities and pipeline relevant to Eloqua?

Yes. Eloqua is a B2B lead-management tool, and its standard funnel is:

**Email → click → form → lead → MQL → SAL → SQL → opportunity → won deal**

- **Lead**: someone who filled in a form.
- **MQL (marketing-qualified lead)**: a lead whose Eloqua lead score passed the agreed threshold (e.g. visited pricing + opened 3 emails).
- **SAL / SQL**: sales accepted it / sales qualified it.
- **Opportunity**: a deal in the CRM (Oracle Sales, Salesforce), linked back to the campaign. This is Eloqua's **closed-loop reporting**.
- **Open pipeline**: total value of opportunities that are still open.
- **Win rate**: won ÷ (won + lost).

Say this: "Eloqua's job is not just clicks, it is pipeline. That is why we show MQLs, opportunities and revenue: it is how marketing proves its value to sales."

### 5.2 "Open pipeline A$0.00" and "Win rate 100%"

- **A$0 open pipeline**: in this sample, every opportunity linked to these campaigns is already closed (won or lost), so nothing is still open. It is a real zero, not missing data. With live data it fills in.
- **Win rate 100% – "small sample: no winner"**: for example, 1 opportunity closed and it was won, so 100%. One deal proves nothing, so Compare refuses to declare a winner. This is a feature: it stops the team making decisions on noise.

### 5.3 Campaign preview

The email as subscribers see it. Sample emails now show the client's logo, brand colour, buttons and website link. Remote images stay blocked until "Load images" is ticked, as in a real inbox (privacy).

---

## 6. The AI Simulator: three planners, three purposes

All three follow the same four steps:
1. **Goal** – what do you want to achieve?
2. **Starting point** – measured numbers from the data (green "Measured" tag) or your own number (grey tag).
3. **Changes** – tick the levers and set how strong each one is.
4. **Your plan** – Cautious / Expected / Ambitious, what moves the result most, the steps to take in the Oracle app, a test plan, and Save.

### 6.1 Eloqua – Pipeline planner

Purpose: "How much pipeline can this campaign or nurture create, and which change should we work on first?"

Levers: sharper subject lines, shorter forms, nurture for leads not yet MQL, faster sales follow-up, late-stage content, email more consented contacts.

Example (sample data): 97,000 delivered emails → about 1,180 leads → 170 opportunities. With shorter forms (+20%), better subject lines (+15%) and faster follow-up (+10%), the expected plan reaches about 260 opportunities. The biggest single lever is the shorter form. Test plan: each subject-line version needs about 17,700 delivered emails.

Say this: "Responsys plans a consumer campaign. Eloqua plans pipeline: it tells sales how many opportunities to expect and which lever gets us there fastest."

### 6.2 Unity – Reach planner

Purpose: "Of the people in this audience, how many can we actually reach, and what is blocking the rest?"

It splits the audience into: ready, blocked by missing fields, blocked by consent, blocked by both. Levers: complete missing fields, re-confirm consent through a preference-centre email.

Example: of 30 people, 12 are ready. Completing half the missing fields and confirming consent for a quarter of the rest makes about 18 reachable (40% → 60%). Add a response rate and value to see what the extra reach is worth.

Say this: "An audience of 30 does not mean 30 emails. Unity shows the real reachable number, and assumed consent never counts as consent."

### 6.3 Infinity – Conversion planner

Purpose: "What is a website fix worth, and how long must the A/B test run to prove it?"

Levers: fix the biggest drop-off step, faster pages, clearer call to action, personalise for returning visitors, more campaign traffic.

Example: 17,400 sessions at 3.1% → about 540 conversions. Fixing the drop-off (+10%) and a clearer call to action (+5%) → about 620. Test plan: each version needs about 22,000 sessions.

Say this: "Infinity turns a web-analytics finding into a business case, and tells you how long the test must run before anyone can claim success."

### 6.4 If someone asks "where is the AI?"

Be honest: the planner numbers come from transparent formulas on purpose, so anyone can check them. The smart part is that it reads the measured starting point from the data, suggests the levers that fit the goal, ranks them by impact and turns them into Oracle-specific next steps. AI-written content lives in Ask AI, the Email Builder, the Nurture Program Builder and the activation plan. The old "Manual calculator" is still under the planner for anyone who wants to type every number.

---

## 7. Unity Audience Builder: what to put in the conditions

A condition is **field + rule + value**. Example: `state` · `is` · `NSW`.

"People who match **all**" means every condition must be true; "**any**" means one is enough.

| Field | Meaning | Example values |
|---|---|---|
| email | Email address | use "has a value" |
| phone | Mobile number | use "has a value" for SMS |
| country / state / city | Where the person lives | AU, NSW, Sydney / BR, SP, São Paulo |
| emailConsent / smsConsent | Marketing consent | granted, denied |
| customerStatus | Where the person is today | customer / member, prospect, lapsed / former member |
| customerSince | Date they joined or the plan started | after 2026-09-27 |
| lastPurchaseAt | Last order date (empty = never bought) | before 2025-11-01 |
| lastVisitAt | Last website visit | after 2026-09-27 |
| lastPageType | Kind of page viewed last | news, brand, plan, product, offer, page |
| lastOfferClickAt | Last click on an offer email | after 2026-07-29 |
| ageVerified | Verified 18+ (alcohol marketing) | yes, no |
| sourceSystem | Which system the record came from | crm, web, store, app |

How it works now:
- Click **"Build this audience"** on a card, or an idea chip: the conditions fill in automatically from the fields in the data, and **"Why these conditions"** explains each one. This works with or without AI.
- Anything the data cannot express is listed under "Not in this data" instead of being guessed.
- **Field guide** (under the conditions) lists every field with the values found in this data.
- "Last 30 days" is counted back from the newest date in the snapshot, so sample data always gives sensible counts.

Example (Endeavour): "Customers aged 18 or over with email consent in New South Wales" → emailConsent is granted · email has a value · state is NSW · ageVerified is yes → for example 33 people.

Example (Amil): "Prospects in São Paulo with an email address and marketing consent" → emailConsent is granted · email has a value · city is São Paulo · customerStatus is prospect → for example 21 people.

Then: **Save as draft** (goes to Follow-up → Drafts) and **Plan activation** (who can be reached, on which channel).

---

## 8. Responsys: buttons in the email preview

The buttons in the Responsys email preview ("Explore our brands", "Read the latest news", "Find out more") now open the client's official page in a new tab. In live Responsys the link table decides the final link; the preview uses the official website so the demo feels real.

---

## 9. One-minute answers for the TL

- **What is new?** Branded Eloqua previews, one-click Unity audiences with explanations, and three different guided planners: pipeline, reach and conversion.
- **Why are the simulators different?** Each Oracle app answers a different business question: Responsys plans a campaign, Eloqua plans pipeline, Unity plans reach, Infinity plans conversion.
- **Is it real data?** The demo uses clearly synthetic data in the client's own words. With live exports or connections, the same screens fill with real numbers.
- **Does it change anything in Oracle?** No. It reads, analyses and drafts. Changes go through Drafts and approval.

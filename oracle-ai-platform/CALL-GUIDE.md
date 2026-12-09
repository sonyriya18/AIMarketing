# Call guide: how to explain every part of the platform

This guide explains every screen: **what it is, why we built it that way, what to say, and a real example.**
Use it with `DEMO-SCRIPT.md` (the 12-minute click path). This guide is the deeper "why" behind each click.

> All numbers in the examples below are **example numbers** to explain the idea. In the call, say "for example".
> The sample data in the app is labelled synthetic. Products, prices and offers come from the real shop feed.

---

## Part 0. Three rules for speaking with confidence

1. **Outcome first, feature second.**
   Don't say "This tab has a funnel chart." Say "This shows where we lose customers. Here's the proof."
2. **One example for every point.**
   A claim without an example sounds like a guess. A claim with an example sounds like experience.
3. **Say the limits calmly and first.**
   "It runs on exported data today. Live connection is phase two." Said early and calmly, this builds trust. If someone else points it out, it looks like you were hiding it.

**A simple shape for every answer (use it all the time):**
> **What it is** → **Why it matters** → **Example** → **What we do next**

---

## Part 1. The 30-second opening

> "Most marketing teams use four Oracle tools: Responsys, Eloqua, Unity and Infinity. Each tool has its own data, its own reports and its own login. So the team spends its time **collecting** numbers instead of **acting** on them.
>
> We built one hub on top of all four. You choose the client, and every app shows that client's brand, website and products. The platform tells you **what needs attention, why, and what to do next**. And it builds the email, audience or journey as a draft for approval.
>
> Three principles: **every number is traceable, the AI never invents facts, and nothing goes live without approval.**"

**Why this opening works:** it names the business problem (time lost collecting data), the solution (one hub) and the trust promise (traceable, no invented facts, approval), all in under 30 seconds.

---

## Part 2. The big picture: why four apps, and why each one is different

Say this early. It answers most of the "why is it different?" questions before anyone asks them.

| App | What Oracle built it for | Who uses it | What success means | So our platform focuses on |
|---|---|---|---|---|
| **Responsys** | Sending large volumes of personalised email and SMS to **consumers** (B2C) through automated journeys ("Programs") | Retail and consumer brands | Opens, clicks, purchases from each send | Planning and building **campaigns and journeys** |
| **Eloqua** | Marketing to **businesses** (B2B): leads, forms, nurture, sales pipeline | B2B marketing teams | Leads → opportunities → deals → revenue | **Pipeline and revenue** from campaigns |
| **Unity** | Customer Data Platform (CDP): one combined view of each customer | Data and CRM teams | Clean, joined, reachable customer profiles | **Audience quality and reach** |
| **Infinity** | Website and app analytics | Digital and web teams | Visitors who convert on the website | **Journeys and conversion** on the website |

**What to say:**
> "Each Oracle tool answers a different business question. Responsys asks: *did this send make money?* Eloqua asks: *did this campaign create pipeline?* Unity asks: *can we actually reach these people?* Infinity asks: *where do visitors drop off?*
> So the AI in each app is built around that app's own question. One generic AI for all four would give generic answers."

**Real example (Endeavour Group, a drinks retailer):**
- **Responsys** sends the Dan Murphy's weekend wine offer to members.
- **Unity** checks how many of those members have a valid email and marketing consent.
- **Infinity** shows how many people clicked through and then left the wine page without buying.
- **Eloqua** fits a B2B side, for example selling to venues and corporate clients.

---

## Part 3. Sign-in and "Choose your account"

**What it is:** after sign-in you choose the client company: Endeavour Group, Amil Dental, or *Other account* (you enter any company's website).

**Why we built it this way:**
- **One platform, many clients.** An agency or consulting team works for several brands. Each client's data is kept separate in the database (row-level security), so one client can never see another's data.
- **Content follows the account.** The logo, colours, industry, website links and products all switch with the client. So an email for Amil Dental never shows Dan Murphy's wine.
- **Subscriptions.** Each client sees only the Oracle tools it pays for.

**What to say:**
> "The first decision is *which client*. Everything after that is in that client's context: brand, industry, website, products. That's how we stop the classic mistake of the wrong logo or the wrong offer in an email."

**Example:**
> "If I choose *Other account* and enter a retailer's website, the platform reads the site: logo, brand colour, industry and key pages. Every email, audience and journey then speaks that brand's language, with no manual setup."

**If asked "Is the client data safe?"**
> "Yes. Every client is a separate workspace. The database enforces it with row-level security, so it's not just hidden on the screen. Every important action is recorded in an audit log."

---

## Part 4. The Home page

### 4a. App cards
**What it is:** one card per Oracle app the client subscribes to.
**Why:** one entry point. The team doesn't need four logins and four browser tabs.

### 4b. "What needs attention"
**What it is:** the top signals from every app, sorted by a published priority rule.
**Why:** a manager's first question is "What should I worry about today?", not "Show me 40 charts".
**What to say:**
> "This is the morning briefing. It ranks issues by impact, using rules we publish, so nobody has to guess why one item comes first."

**Example:** "The Eloqua bounce rate is above the limit on one campaign" appears above "a small drop in opens", because bounces hurt sender reputation for **all** future emails.

### 4c. "Your work queue"
**What it is:** follow-ups waiting for you or your team (drafts to approve, action plans, investigations).
**Why:** insight without follow-through is wasted. This turns findings into owned tasks.

### 4d. "Products & offers" (the shop connection)
**What it is:** connect the client's product feed (Google Merchant, Shopify, CSV or JSON). The platform shows products, categories, sale prices, stock, and the live offers from the website's home page.

**Why we built it this way:**
- **No new integration project.** Retailers already keep this feed for Google Shopping or Shopify.
- **Offers are copied word for word**, with the date we checked them and a link to the source. Marketing can't accidentally promise something the website doesn't.
- **Prices count as fresh for 24 hours.** After that, emails warn you before sending.

**What to say:**
> "This is the single source of truth for products. Every channel, whether email, audience or analytics, now uses the same prices and the same offers, each with a date stamp."

**Example:**
> "Say a tent drops from $299 to $219 on the website. The email builder shows *Save 27%* automatically. If the tent sells out tomorrow, the email checks warn us before we send. No more emails promoting sold-out products."

**For Responsys button:** downloads the whole catalogue as a CSV file in the format of a Responsys **supplemental table** (a product table Responsys can use for personalisation).

---

## Part 5. The tabs every app shares (Eloqua, Unity, Infinity)

Every app has the same **six main tabs**, so the team learns the platform once.

| Tab | One-line purpose |
|---|---|
| **Summary** | Health check: top recommendations, measures and data limits |
| **AI Simulator** | "What if we improve X?" Planning with your own assumptions |
| **Analyze** | Deep dive into one campaign, audience or journey |
| **Compare** | Two to four items side by side, fairly |
| **Builder** | Create the email, audience or journey |
| **Ask AI** | Questions in plain English, answered from the evidence |

### 5a. Summary
**What it shows:**
- **Top recommendations:** each one has the evidence, the next step and how to measure success.
- **Measures:** every number links to its formula and source records.
- **What data would make this assessment stronger:** which exports are missing.
- **Data limitations.**

**Why:** executives don't trust a number they can't trace. "Unavailable" is shown as unavailable, **never as zero**, because a fake zero leads to a wrong decision.

**What to say:**
> "Every number here can be audited. Click it and you see the formula and the records behind it. If data is missing, we say so. We never fill the gap with a guess."

**Example:**
> "The open rate is shown as *unique opens ÷ delivered*, with a note that machine opens, like Apple Mail Privacy Protection, can inflate it. That one note stops the team celebrating a fake improvement."

### 5b. AI Simulator (see Part 10 for why it differs per app)
**What it is:** "Explore a planning scenario". Measured values are filled in from the data. You add your assumptions, and it calculates the result.
**Why:** budget meetings run on "what if" questions. This makes the assumptions **explicit and saved**, so later you can check whether they were realistic.
**Key rule to say:**
> "A scenario is clearly labelled *hypothetical*. It never changes Oracle data, and it's never shown as a real result."

**Also inside:** an **Experiment sample-size calculator** (Eloqua and Infinity).
> "Before an A/B test, it tells us how many people we need per group to trust the result, at 5% significance and 80% power. That stops us from calling a winner on 200 people."

**Example:** a 2% click rate, and we want to detect a change of 0.5 percentage points. The calculator says how many recipients each group needs. If the list is too small, we don't run that test.

### 5c. Analyze
**What it is:** pick one campaign (Eloqua), audience (Unity) or journey (Infinity) and get a scoped assessment with its own recommendations.
**Why:** an overall average hides problems. One weak campaign can look fine inside a strong total.
**Example:**
> "The overall click rate looks fine at 3%. But the webinar invite campaign alone is at 0.8%. Analyze finds it, and the recommendation says what to check first."

**Infinity extra: "Configure a journey".** You choose events in order (for example *product view → add to cart → checkout*) and a time window.
> "We build funnels only from time-stamped events, never from report totals. Totals can't tell you the order people did things in."

### 5d. Compare
**What it is:** two to four items side by side, plus a **Comparability** panel.
**Why:** unfair comparisons cause bad decisions. The panel lists differences in audience, period and definitions. **No winner is declared** from incomparable data.
**What to say:**
> "Most dashboards just put two numbers side by side. We first check whether the comparison is fair."
**Example:**
> "Campaign A went to loyal members and campaign B to cold leads. A's higher click rate tells us about the audience, not about the email. The Comparability panel flags exactly that."

### 5e. Ask AI (Ask Eloqua AI, Ask Unity AI, Ask Infinity AI)
**What it is:** ask in plain English, for example "Why did clicks drop in November?"
**Why it's safe:**
- Answers use **only** this data's evidence and the client's **approved playbooks**.
- If the AI writes a number that isn't in the evidence, **the answer is rejected**.

**What to say:**
> "It's a *grounded* AI. It can explain and summarise, but it can't make up a number. If it tries, the system blocks the answer."

**Example question:**
> "Which campaign had the highest unsubscribe rate last month, and what should we test?"
The answer names the campaign, quotes the measured rate and suggests a test, with every number traceable.

### 5f. Follow-up: Action plans, Drafts, Investigations, Reports, Notifications
| Screen | What it is | Why |
|---|---|---|
| **Action plans** | A recommendation turned into an owned task, with **measured value** (for example time saved) | Insight → action → proof of value |
| **Drafts** | Emails, audiences and programs waiting for review. **Another person** with approval rights must approve | Separation of duties: nobody approves their own work |
| **Investigations** | For a problem: **hypotheses (not proven)** and next checks. **Combined evidence** links two apps through an approved ID mapping | Root-cause thinking, not blame |
| **Reports** | Saved assessments | Monthly reviews with the same definitions every time |
| **Notifications** | Internal inbox for new findings | Nobody misses a red flag |

**Combined evidence example:**
> "We approve a mapping, say *Eloqua campaign ID = Infinity campaign code*. Now one investigation can show that the email got clicks but the landing page lost 70% of visitors. Email alone or web alone would never show that."

### 5g. Data & connections
- **Upload exports** or connect an Oracle instance. Every import becomes a **fixed snapshot (dataset version)**. Old reports never change when new data arrives.
- **Oracle connections** have honest states: *configured*, *connectivity-tested*, *sample-reconciled* and *production-validated* are different steps.
- **Scheduled assessment:** creates an internal digest; it doesn't send emails or Slack messages.
- **Approved playbooks:** client guidance the AI may quote. Uploaded text is treated as **data, never as instructions**, which protects against prompt injection.
- **Assessment policy:** the thresholds the rules use (for example "a bounce rate above X% is a problem"). Clients can tune them.

**What to say:**
> "Snapshots mean audit-proof history. If the CFO asks in March what we knew in January, we can show exactly that."

---

## Part 6. Eloqua (B2B: leads to revenue)

Main tabs: Summary · AI Simulator · **Analyze Campaign / Nurture** · **Compare Campaigns** · **Email Builder** · **Ask Eloqua AI**

### 6a. Email Builder
**What it is:** build an email in the client's brand (logo, colours, website links), preview it as subscribers will see it, and save it as a draft.

**Key features and why:**
| Feature | Why |
|---|---|
| **Start from** templates, including "Picked for you: products & offers from the shop" | A first draft in seconds, not hours |
| **Blocks** (header, text, button, image, products, offer…) | Same building idea as Eloqua's own editor, so it's familiar |
| **Refine with AI** (for example "make the tone friendlier") | AI polishes wording; **links stay, and no new numbers can be added** |
| **Products and offer blocks are locked** | The AI may keep or remove them but **never rewrite** them, because prices and offers must match the source |
| **Checks panel** | Stops sending with stale prices (more than 24 hours old), sold-out products, changed prices or an expired offer |
| **Nothing is sent** | Drafts only, approved by another person |

**What to say:**
> "The AI is the copywriter, not the pricing team. It can make the words better. It can't touch a price, a link or an offer."

**Example:**
> "For Amil Dental, I ask: *Make the subject line warmer for HR managers.* The AI rewrites the line. If it tried to add '50% off', the system would block it, because 50% isn't in our email or our sources."

### 6b. Nurture Program Builder
**What it is:** design a multi-step Eloqua program: entry → email → wait → decision ("opened?" / "clicked?") → next email. The emails use the client's brand. You see **projected contacts at each step**, based on **measured rates** from the data.

**Why:**
- In B2B, one email rarely closes a deal. Nurture programs warm leads up over weeks.
- The projection uses **this client's real rates**, not industry averages, so it's realistic.

**What to say:**
> "Before we build anything in Eloqua, we can see how many contacts reach each step, using the client's own open and click rates. If only 40 people reach the last email, we redesign before we build."

**Example:**
> "Amil Dental: 5,000 HR contacts enter. Email 1 is the plan overview. We wait 3 days. People who clicked get Email 2, a cost calculator. People who didn't get a shorter reminder. The flow shows each branch's expected size."

### 6c. Eloqua AI Simulator: the pipeline chain
**Inputs:** delivered emails (measured) and baseline click rate (measured). Then your assumptions: new click rate, click → form rate, form → opportunity rate, win rate, average deal value.
**Formula:** extra clickers → extra form fills → extra opportunities → extra wins → **hypothetical revenue**.

**Worked example (example numbers):**
- 10,000 delivered; the click rate improves from **2% to 3%** → **100 extra clickers**
- 20% fill the form → **20 extra leads**
- 25% become opportunities → **5 opportunities**
- 20% win rate → **1 extra deal**
- Average deal $50,000 → **$50,000 hypothetical revenue**

**What to say:**
> "In B2B, a click is only worth something if it moves down the pipeline. So the simulator translates *one percentage point more clicks* into *what it could mean in revenue*. Every assumption is written down and saved."

---

## Part 7. Unity (customer data: can we reach the right people?)

Main tabs: Summary · AI Simulator · **Analyze Data / Audience** · **Compare Audiences** · **Audience Builder** · **Ask Unity AI**

### 7a. Audience builder
**What it is:** describe who you want in plain English, see **how many people match** in this data, and save the audience as a draft. Nothing is created in Unity.
**Why:** marketers think in sentences ("lapsed wine buyers in Sydney"), not in database fields.
**Example:**
> "*Members who bought red wine in the last 90 days but haven't opened an email in 30 days.* The AI maps that to the fields this Unity instance actually has and shows the count."

### 7b. Product-interest audiences (from the shop)
Ready-made audience ideas: one per top category (for example *Tents browsers*), plus **Deal seekers** and **Waiting for stock**. Each one comes with an activation idea (which email, which products).
> "We turn the catalogue into segments based on intent. People who want tents get tents, not a generic newsletter."

### 7c. Activation plan: "Who can really be reached?"
**What it shows:** people reachable by **email**, by **SMS**, on **any channel**, the **recommended channel**, and **why people can't be reached**: no contact field, consent denied, consent expired, no consent record, missing fields. Also destinations, identity and data quality, and countries.

**Why:** an audience of 100,000 is useless if only 30,000 can legally be contacted. This is the number that matters.

**What to say:**
> "Segment size is a vanity number. *Reachable with consent* is the real number. And we show exactly why the rest are blocked, so the data team knows what to fix."

**Example (example numbers):**
> "50,000 in the audience. 31,000 reachable by email. 6,000 blocked because consent expired. That's a re-permission campaign waiting to happen."

### 7d. Customer profile
One person across every linked record: merged fields, consent and audiences. **Every lookup is recorded in the audit log** (privacy).
> "This is the 360° customer view. And because it shows personal data, every lookup is logged, which privacy laws like GDPR expect."

### 7e. Identity flow
A diagram of how source records join into one profile.
> "If identity matching is weak, every audience is wrong. This shows the join quality."

### 7f. Unity AI Simulator: the reach chain
**Inputs (measured):** ready members, blocked only by fields, blocked only by consent, blocked by both. **Assumptions:** what share of missing fields you'll fix, and what share of consent you'll verify.
**Result:** projected ready members and how many more people you can reach.

**Worked example (example numbers):**
- Ready today: 30,000. Blocked only by missing fields: 8,000.
- If the data team fixes **50%** of those → **+4,000 reachable people**, without spending on new customers.

**What to say:**
> "In a CDP, the cheapest growth is fixing the data you already have. This shows the value of a data-quality project in *people we can reach*. That makes it easy to justify the budget."

---

## Part 8. Infinity (web analytics: where do we lose visitors?)

Main tabs: Summary · AI Simulator · **Analyze Journey** · **Compare Journeys / Cohorts** · **Journey Flow** · **Ask Infinity AI**

### 8a. Product pages (shop + web)
**What it shows:** web traffic joined to the catalogue. Tags:
- **Sold out, still visited:** demand we're losing.
- **On sale, few visits:** a discount nobody sees.
- **Popular:** good candidates for "Picked for you" emails.

**What to say:**
> "Most retailers see web analytics and the catalogue separately. Joined together, they tell you what to *do*."

**Example:**
> "A sold-out tent still gets 1,200 sessions a week. Action: a back-in-stock alert, plus similar tents in stock on that page."

### 8b. Journey flow and "Pages to look at first"
How visitors move between pages, and the pages with the highest bounce rate (among pages with enough entries). **Improve this journey with AI** suggests fixes.
> "We only flag pages with enough traffic, so we don't panic about a page with 5 visits."

### 8c. Journey What-If
**What it is:** the measured funnel (for example *home → product → cart → checkout*). You improve one step's continuation rate and see the projected conversions. AI suggests **what to test** on that step, backed by page evidence for each step.
**Why:** it shows which step is worth fixing first. Improving the worst step usually gives the biggest gain.
**What to say:**
> "The AI suggestions are labelled *proposals to test, not facts*. We measure the step again after each change. That's how a mature optimisation team works."

### 8d. Infinity AI Simulator: the conversion chain
**Formula:** extra conversions = sessions × (new rate − baseline rate); value = extra conversions × your value per conversion.
**Worked example (example numbers):** 20,000 sessions; conversion rises from **2.0% to 2.5%** → **100 extra conversions** × $80 average order → **$8,000 hypothetical value**.

---

## Part 9. Responsys (B2C: campaigns and journeys)

**Important to say first:**
> "The Responsys module is our team lead's own application, embedded as it is. We kept its code unchanged and protected it with an automatic check. The platform adds the account, the logo and the shop products around it."

**Why it looks a bit different:** it's a separate, proven application. Rebuilding it would add risk and no value. **Its tabs are shown in the platform bar**, so it still feels like one product.

Tabs: **Summary · AI Simulator · Analyze Campaign · Compare Campaigns · Ask AI**

### 9a. Summary (executive briefing)
Account-level performance and an AI summary of what's working and what isn't.

### 9b. AI Simulator: a full campaign planner in 7 steps
| Step | What it does | Why |
|---|---|---|
| 1. **AI Marketing Strategy** | Ranks strategies (Win-back, Cart Recovery, Retention & Loyalty, Re-engagement, Welcome & Onboarding and others) from the measured results; the AI pick is shown with its reason | Start from *what the data says works* |
| 2. **Recommended Audience** | Message count, minus opt-outs | Honest size: counts messages, not unique people |
| 3. **Audience Actions** | What this audience receives | Clear plan |
| 4. **Responsys Program Flow** | The journey as a Responsys Program, labelled *proposed, not deployed* | Speaks the Responsys language the team already knows |
| 5. **Recommended Campaigns & Templates** | Choose one of two campaigns, then its business email template | Speed, with choice kept |
| 6. **Campaign Simulation** | Pick a historical baseline, audience size, launch day and time | Uses this client's real past rates |
| 7. **Expected Outcomes** | Expected opens, clicks and conversions for **one send** | Labelled *estimated, not a forecast* |
| → **Create this campaign** | Opens the campaign builder as a draft | From plan to a ready email in one flow |

### 9c. Campaign builder (after "Create campaign")
- Email fields in the client's brand (Endeavour Group, Amil Dental or any other account).
- **Products & offers from the shop:** choose *Biggest savings* or *Featured products*, 2, 3, 4 or 6 products, and **Use offer**, which fills the offer box with the exact website wording.
- **Copy RPL / Download .htm:** RPL is Responsys's own personalisation language, so the output is **Responsys-ready**.

**What to say:**
> "From *what should we do?* to *a ready Responsys email* in one screen. The strategy comes from data, the audience is honest, the email is in the brand, and the products are live from the shop."

**Example (Endeavour Group):**
> "The strategy says *win back lapsed members*. The audience is members with no purchase in 90 days, minus opt-outs. Launch Thursday 6 pm, because past sends show that's strongest before the weekend. Then the email shows the three biggest wine savings this week and the exact home-page offer."

### 9d. Analyze Campaign, Compare Campaigns, Ask AI
Same ideas as Part 5: a deep dive into one campaign, a fair battlecard comparison, and grounded questions. Ask AI also knows your **last simulator scenario**, so you can ask: "Is this plan realistic compared with our best campaign?"

---

## Part 10. The big question: "Why is the AI Simulator different in Eloqua and Responsys?"

**Short answer to say:**
> "Because the business question is different. Responsys is B2C execution: you send to consumers and want purchases from *this* send. So its simulator plans a whole campaign, from strategy to audience, send time and template, and ends with *Create campaign*.
> Eloqua is B2B: a click is only the start of a long sales cycle. So its simulator follows the pipeline from click to form, opportunity, deal and revenue.
> Same idea, a *what-if* with your assumptions written down, but each one is built for how that Oracle product makes money."

| | **Responsys simulator** | **Eloqua simulator** | **Unity simulator** | **Infinity simulator** |
|---|---|---|---|---|
| Business | B2C consumer journeys | B2B leads and pipeline | Customer data platform | Website analytics |
| The question | "What campaign should we run, and what will one send deliver?" | "What is a better click rate worth in pipeline and revenue?" | "How many more people can we reach if we fix data and consent?" | "What are more conversions on the website worth?" |
| Inputs | Strategy, audience, launch day and time, historical baseline | Delivered, click rates, form, opportunity and win rates, deal value | Ready and blocked members, fix rates | Sessions, conversion rates, value per conversion |
| Output | Expected opens, clicks and conversions + **Create campaign** | Extra leads, opportunities, wins, hypothetical revenue | Extra reachable people | Extra conversions, hypothetical value |
| Shape | A 7-step planner (strategy → email) | A calculator for one chain | A calculator for one chain | A calculator + Journey What-If funnel |

**Why the Responsys one is more "guided":** it's our team lead's proven design for consumer campaigns, where speed from idea to send matters most. The other three follow one shared pattern on purpose, so the team learns them once.

**If asked "Could Eloqua have the same 7-step planner?"**
> "Yes. The Nurture Program Builder is already the Eloqua version of that idea, because in B2B the 'campaign' is usually a multi-step nurture, not a single send."

---

## Part 11. "How much is really AI?" (say it honestly, with confidence)

| Part | How it works | Why we did it that way |
|---|---|---|
| Numbers, rates, funnels | **Exact formulas** on the data | Numbers must be exact and auditable; AI is not used for maths |
| Recommendations and insights | **Published rules** (for example "sold out but still visited") | Explainable: you can see *why* something was flagged |
| Writing emails, summaries, answers, strategy text | **AI (large language model)** | This is where AI is strongest: language |
| Safety | **Guardrails**: no invented numbers, locked prices and links, playbooks read as data only | Trust: one wrong price in an email costs more than the AI saves |

**What to say:**
> "We use AI where it's strongest, language and reasoning, and exact rules where accuracy matters, like numbers and prices. That's a deliberate design choice. Enterprise clients need explainable recommendations, not a black box."

---

## Part 12. Security and governance (short and strong)

- **Separate client workspaces**, enforced in the database (row-level security).
- **Roles:** viewers can't change anything; approvals need a **different person** (separation of duties).
- **Audit log** for connections, imports, customer-profile lookups and approvals.
- **Drafts only:** nothing is sent or created in Oracle today.
- **Credentials are never shown** and never packaged.
- **The AI treats uploaded documents as data, never as instructions** (protection against prompt injection).

> "We designed it the way a bank would want it: least privilege, four-eyes approval, full audit trail."

---

## Part 13. The honest limits, said like a plan (not like an apology)

| Limit today | How to say it |
|---|---|
| Runs on exported data, not live Oracle connections | "Phase 1 proves the value on exports. Phase 2 connects live APIs. The connection screens and states are already built." |
| Nothing is pushed to Oracle | "By design: drafts and approval first. 'Send to Oracle with approval' is the next phase." |
| Demo engagement data is synthetic | "The engagement numbers are demo data. The brand, website, products and offers are real." |
| Product picks are the same for everyone | "Next: products picked for each person from what they viewed or bought, using Responsys supplemental tables and Unity product interest." |
| Mostly rules, not machine-learning predictions | "Next: predicted scores, like likely to buy or likely to leave, using Oracle's own scoring where the client has it." |

**Roadmap line to close with:**
> "Phase 1: insight and drafts, today. Phase 2: live connections and send-to-Oracle with approval. Phase 3: personal recommendations, predicted scores and automatic back-in-stock and price-drop journeys."

---

## Part 14. Tough questions and confident answers

| Question | Answer |
|---|---|
| "Why not just use Oracle's own dashboards?" | "Oracle's dashboards are excellent inside each tool. We add the layer *across* tools: one priority list, combined evidence and the next action. And we keep the client's brand and products consistent everywhere." |
| "Is this replacing Oracle?" | "No. It sits on top of Oracle and makes the team faster in it. Oracle stays the system that sends and stores." |
| "Can the AI make mistakes?" | "It can write imperfect wording, so a human approves every draft. It can't change numbers, prices or links. Those are blocked by the system, not just by a prompt." |
| "Which AI model do you use?" | "The administrator connects the AI provider with a secure key, which is never shown on screen. The platform also runs fully without AI, with rules and formulas, if a client doesn't allow AI." |
| "How do you know a recommendation is right?" | "Each one shows its evidence, the next step and **how to measure success**. We treat it as a hypothesis and confirm it with the measurement or an A/B test." |
| "What if data is missing?" | "We show *unavailable*, never zero, and the Summary lists which export would fill the gap." |
| "How long to set up a new client?" | "Enter the website: brand, industry and pages are read automatically. Connect the product feed and upload exports. A demo-ready workspace takes minutes, not weeks." |
| "Why do Unity counts differ from Responsys counts?" | "Responsys counts **messages sent**, so one person can receive many. Unity counts **people**. We label both clearly so nobody mixes them up." |
| "Why is open rate not the main KPI?" | "Privacy features, like Apple Mail, open emails automatically, which inflates opens. We focus on clicks, conversions and pipeline, and we note the open-rate caveat." |
| "What about GDPR or privacy?" | "Customer data stays in the client's Oracle. We store product data and exported metrics per client, with audit logs, and every profile lookup is logged." |
| "Can it work for clients without an online shop?" | "Yes. Everything works without a shop. The product features switch on when a feed is connected." |
| "What did *you* build vs the team lead?" | "Responsys is the team lead's application, kept unchanged. The platform around it (accounts, branding, Eloqua, Unity, Infinity, shop connection, AI guardrails) is the new part, built to plug into it." |

---

## Part 15. Words that make you sound senior

**Use these:**
- "single source of truth", "traceable", "auditable"
- "intent-based audiences", "reachable with consent"
- "hypothesis, then measure", "test and learn"
- "governed by design", "four-eyes approval", "separation of duties"
- "time to market", "protect revenue", "reduce wasted spend"
- "Phase 1 / Phase 2 / Phase 3"

**Avoid these:**
- "It's fully automatic." (It isn't. Approval is the point.)
- "The AI knows everything." (It's grounded in evidence on purpose.)
- "Guaranteed uplift." (Say "hypothetical projection" or "to be tested".)
- "Real-time." (Say "refresh on demand", or "live connection in phase 2".)

**Pace tips:**
- Pause after each **outcome** sentence. Let it land.
- When asked something you don't know: *"Good question. I'll confirm the exact detail and come back to you today."* That's a confident answer, not a weak one.

---

## Part 16. Closing (45 seconds)

> "To sum up, we took four separate Oracle tools and gave the team one place to **see what matters, understand why, and act**.
> Every number is traceable. The AI writes but never invents. And nothing goes live without approval.
> The client's own brand and products drive every channel, with real prices and real offers.
> The next step is a pilot with one brand: connect the live feeds and measure the uplift over one campaign cycle."

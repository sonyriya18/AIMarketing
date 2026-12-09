# Call guide: how to explain every part of the platform

This guide explains every screen: **what it is, why we built it that way, what to say, and a real example.**
Use it with `DEMO-SCRIPT.md` (the 12-minute click path). This guide is the deeper "why" behind each click.

> All numbers in the examples below are **example numbers** to explain the idea. In the call, say "for example".
> The sample data in the app is labelled synthetic. The client's brand and website are real.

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
> We built one hub on top of all four. You choose the client, and every app shows that client's brand and website. The platform tells you **what needs attention, why, and what to do next**. And it builds the email, audience or journey as a draft for approval.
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
- **Content follows the account.** The logo, colours, industry and website links all switch with the client. So an email for Amil Dental never shows Dan Murphy's wine.
- **Subscriptions.** Each client sees only the Oracle tools it pays for.

**What to say:**
> "The first decision is *which client*. Everything after that is in that client's context: brand, industry, website. That's how we stop the classic mistake of the wrong logo or the wrong offer in an email."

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

### 4d. Content that follows the client's website
**What it is:** the platform reads the client's official website: logo, brand colours, industry, key pages and links. Every email, campaign and audience uses them.
**Why:** nobody has to type brand details into four tools, and every channel looks and sounds like the client.
**What to say:**
> "We don't set up the brand four times. The website is the source, and every channel follows it."

**Example:**
> "For Endeavour Group, emails use their navy brand, their own website links and the responsible-service line a drinks company needs. In Responsys, Welcome and Re-engagement campaigns can include an offer published on their website, copied word for word, after we confirm the terms."

**Product catalogue (optional, turned off):** a client's product feed can be switched on later (`SHOP_FEED=on`) for product blocks in emails. It's not needed for the demo.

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
| **Start from** templates made for the client (for example "Endeavour Group – welcome") | A first draft in seconds, not hours |
| **Blocks** (heading, text, bullet list, columns, button, image, divider) | Same building idea as Eloqua's own editor, so it's familiar |
| **Refine with AI** (for example "make the tone friendlier") | AI polishes wording; **links stay, and no new numbers can be added** |
| **Checks panel** | Checks subject length, preview text, a clear call-to-action button, secure links and images, and image alternative text |
| **Cards from the official website** ("Compare plans", "Our brands") | The plans, products or brands the client's website publishes, with prices exactly as published and the date they were read |
| **Member benefit warning** | A benefit for existing members (e.g. Amil's Desconto Farmácia) must never go to prospects; the Checks panel says so |
| **Nothing is sent** | Drafts only, approved by another person |

**What to say:**
> "The AI is the copywriter, not the fact-checker. It can make the words better. It can't change a link or invent a number."

**Example:**
> "For Amil Dental, I ask: *Make the subject line warmer for HR managers.* The AI rewrites the line. If it tried to add '50% off', the system would block it, because 50% isn't in our email or our sources."

**Example (website cards):**
> "Start from 'Compare plans – from the official website'. For Amil Dental you get three plan cards: Dental Bronze Doc PF a partir de R$42,42 por mês/vida, Prata Clareia PF R$75,65 and Ouro Orto PF R$111,77, each with 'Encontre seu dentista' to the official plan page. For Endeavour Group you get brand cards (ALH, BWS, Dan Murphy's…) with no prices, because of alcohol marketing rules."

### 6b. Nurture Program Builder
**What it is:** design a multi-step Eloqua program: entry → email → wait → decision ("opened?" / "clicked?") → next email. The emails use the client's brand. You see **projected contacts at each step**, based on **measured rates** from the data.

**Why:**
- In B2B, one email rarely closes a deal. Nurture programs warm leads up over weeks.
- The projection uses **this client's real rates**, not industry averages, so it's realistic.

**What to say:**
> "Before we build anything in Eloqua, we can see how many contacts reach each step, using the client's own open and click rates. If only 40 people reach the last email, we redesign before we build."

**Example:**
> "Amil Dental: 5,000 HR contacts enter. Email 1 is the plan overview. We wait 3 days. People who clicked get Email 2, a cost calculator. People who didn't get a shorter reminder. The flow shows each branch's expected size."

**Compare plans step:** when the website publishes plans, the template adds a "Compare plans" email two days after the first email, with the first listing's plan cards. *Why:* a prospect who has read the overview is ready to compare real plans and prices.

### 6c. Eloqua AI Simulator: the Pipeline planner
**Four steps:** 1. goal (grow pipeline from a campaign / improve a nurture / reach more of the database) → 2. starting point, measured from the data (delivered, click rate, click-to-form, lead-to-MQL, lead-to-opportunity, win rate, average deal) → 3. changes to tick (subject lines, shorter forms, nurture, faster follow-up, late-stage content, more contacts) → 4. plan: Cautious / Expected / Ambitious, what moves it most, the Eloqua steps, and the A/B test size.
**Chain:** clickers → leads → MQLs → opportunities → wins → **pipeline and revenue**. The manual calculator is still under "Manual calculator".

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

**Who gets which offer:** audience ideas from the client's website. *Example:* Amil Dental: "Plan prospects: Para você, CPF" get the 3 personal plan cards, "Plan prospects: Para sua empresa, CNPJ" get the 5 business plan cards, and "Current members" get the member benefits. *Why:* the right offer to the right people; member benefits never go to prospects.

### 7b. Activation plan: "Who can really be reached?"
**What it shows:** people reachable by **email**, by **SMS**, on **any channel**, the **recommended channel**, and **why people can't be reached**: no contact field, consent denied, consent expired, no consent record, missing fields. Also destinations, identity and data quality, and countries.

**Why:** an audience of 100,000 is useless if only 30,000 can legally be contacted. This is the number that matters.

**What to say:**
> "Segment size is a vanity number. *Reachable with consent* is the real number. And we show exactly why the rest are blocked, so the data team knows what to fix."

**Example (example numbers):**
> "50,000 in the audience. 31,000 reachable by email. 6,000 blocked because consent expired. That's a re-permission campaign waiting to happen."

### 7c. Customer profile
One person across every linked record: merged fields, consent and audiences. **Every lookup is recorded in the audit log** (privacy).
> "This is the 360° customer view. And because it shows personal data, every lookup is logged, which privacy laws like GDPR expect."

### 7d. Identity flow
A diagram of how source records join into one profile.
> "If identity matching is weak, every audience is wrong. This shows the join quality."

### 7e. Unity AI Simulator: the Reach planner
**Four steps:** 1. goal (launch to this audience / fix data / re-permission campaign) → 2. choose the audience: ready, blocked by fields, blocked by consent, blocked by both are measured → 3. fixes: complete missing fields (share), re-confirm consent (share) → 4. plan: reachable people and share of the audience in three cases, which fix adds most, the steps in Unity, and (optional) responses and value.
**Result:** how many more people you can really reach, without counting assumed consent as consent.

**Worked example (example numbers):**
- Ready today: 30,000. Blocked only by missing fields: 8,000.
- If the data team fixes **50%** of those → **+4,000 reachable people**, without spending on new customers.

**What to say:**
> "In a CDP, the cheapest growth is fixing the data you already have. This shows the value of a data-quality project in *people we can reach*. That makes it easy to justify the budget."

---

## Part 8. Infinity (web analytics: where do we lose visitors?)

Main tabs: Summary · AI Simulator · **Analyze Journey** · **Compare Journeys / Cohorts** · **Journey Flow** · **Ask Infinity AI**

### 8a. Journey flow and "Pages to look at first"
How visitors move between pages, and the pages with the highest bounce rate (among pages with enough entries). **Improve this journey with AI** suggests fixes.
> "We only flag pages with enough traffic, so we don't panic about a page with 5 visits."

### 8b. Journey What-If
**What it is:** the measured funnel (for example *home → product → cart → checkout*). You improve one step's continuation rate and see the projected conversions. AI suggests **what to test** on that step, backed by page evidence for each step.
**Why:** it shows which step is worth fixing first. Improving the worst step usually gives the biggest gain.
**What to say:**
> "The AI suggestions are labelled *proposals to test, not facts*. We measure the step again after each change. That's how a mature optimisation team works."

### 8c. Infinity AI Simulator: the Conversion planner
**Four steps:** 1. goal (fix drop-off / improve page experience / grow with traffic and personalisation) → 2. measured sessions and conversion rate (+ your value per conversion) → 3. fixes: biggest drop-off step, faster pages, clearer call to action, personalisation, more campaign traffic → 4. plan in three cases, what moves it most, the steps in Infinity, and **how many sessions (and days) the A/B test needs**.
**Formula:** conversions = sessions × conversion rate; each fix lifts the rate by its relative %; value = conversions × your value per conversion.
**Worked example (example numbers):** 20,000 sessions; conversion rises from **2.0% to 2.5%** → **100 extra conversions** × $80 average order → **$8,000 hypothetical value**.

---

## Part 9. Responsys (B2C: campaigns and journeys)

**Important to say first:**
> "The Responsys module is our team lead's own application, embedded as it is. We kept its code unchanged and protected it with an automatic check. The platform adds the account, the logo and the brand around it."

**Why it looks a bit different:** it's a separate, proven application. Rebuilding it would add risk and no value. **Its tabs are shown in the platform bar**, so it still feels like one product.

Tabs: **Summary · AI Simulator · Analyze Campaign · Compare Campaigns · Ask AI**

### 9a. Summary (executive briefing)
Account-level performance and an AI summary of what's working and what isn't. It also shows **"Send relevant offers to the right audience"**: how many plan cards the website publishes and in which listings (for Amil Dental: 8, in "Para você, CPF" and "Para sua empresa, CNPJ"), and which benefits are for members only.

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
- **Website offer (Welcome, Re-engagement, Revenue, Win-back, Engagement, Cart and Retention campaigns; Retention gets member benefits only):** include an offer published on the client's website, in its original words, after ticking that the terms were checked. Choices: no offer, **Website plan cards** for each listing on the website (for Amil Dental: "Para você, CPF (3)" and "Para sua empresa, CNPJ (5)"), **All eligible website offers (N)**, or one offer, each shown with its price. Business plans show the price per person and per group size (e.g. "2 a 29 pessoas: R$26,90"). *Example:* for Amil Dental, "Website plan cards: Para você, CPF (3)" puts Dental Bronze Doc PF (a partir de R$42,42 por mês/vida), Prata Clareia PF (R$75,65) and Ouro Orto PF (R$111,77) as cards in the email, each with an "Encontre seu dentista" button to the official plan page. Member-only offers (Invisalign, Desconto Farmácia) are greyed out for inactive prospects. *Why:* real, current plans and prices from the client's own website, never invented.
- **Accounts without plans (Endeavour Group and Other accounts):** the same dropdown offers **Website news cards: latest articles**, **Website brand cards** and **Website page cards: key pages**, read from the client's own website (title, description, a "Read more" or "Learn more" button, no prices). Each choice is marked "News:", "Brand:" or "Page:". *Example:* for Endeavour Group, "Website news cards: latest articles (4)" puts the four latest news stories in the email as cards, each linking to the article. *Why:* every account gets real content to use, and links that no longer open their own page are left out.
- **The same cards in Eloqua, Unity and Infinity:** in the Eloqua Email Builder, *Start from* offers "Latest news – from the official website" (or "Our brands" / "Find out more"), and the strip above the blocks has "Add news cards". Nurture programs get a "Latest news" email after the first email when the website has no plans. Unity shows "News readers" and "Key page visitors" audiences. Infinity shows "Website pages" when the uploaded data has visits to those pages. *Example:* for Endeavour Group, "Latest news – from the official website" builds an email with the four latest articles, each with "Read more". *Why:* one source of truth, the client's website, in every application.
- **Copy RPL / Download .htm:** RPL is Responsys's own personalisation language, so the output is **Responsys-ready**.

**What to say:**
> "From *what should we do?* to *a ready Responsys email* in one screen. The strategy comes from data, the audience is honest, and the email is in the client's brand."

**Example (Endeavour Group):**
> "The strategy says *win back lapsed members*. The audience is members with no purchase in 90 days, minus opt-outs. Launch Thursday 6 pm, because past sends show that's strongest before the weekend. Then the email comes out in Endeavour Group's brand, ready for review."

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
| Safety | **Guardrails**: no invented numbers, links kept as they are, playbooks read as data only | Trust: one wrong number in an email costs more than the AI saves |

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
| Demo engagement data is synthetic | "The engagement numbers are demo data. The client's brand and website are real." |
| No product recommendations yet | "Next: connect the client's product list, then products picked for each person from what they viewed or bought, using Responsys supplemental tables and Unity product interest." |
| Mostly rules, not machine-learning predictions | "Next: predicted scores, like likely to buy or likely to leave, using Oracle's own scoring where the client has it." |

**Roadmap line to close with:**
> "Phase 1: insight and drafts, today. Phase 2: live connections and send-to-Oracle with approval. Phase 3: personal recommendations, predicted scores and automatic back-in-stock and price-drop journeys."

---

## Part 14. Tough questions and confident answers

| Question | Answer |
|---|---|
| "Why not just use Oracle's own dashboards?" | "Oracle's dashboards are excellent inside each tool. We add the layer *across* tools: one priority list, combined evidence and the next action. And we keep the client's brand and products consistent everywhere." |
| "Is this replacing Oracle?" | "No. It sits on top of Oracle and makes the team faster in it. Oracle stays the system that sends and stores." |
| "Can the AI make mistakes?" | "It can write imperfect wording, so a human approves every draft. It can't invent numbers or change links. Those are blocked by the system, not just by a prompt." |
| "Which AI model do you use?" | "The administrator connects the AI provider with a secure key, which is never shown on screen. The platform also runs fully without AI, with rules and formulas, if a client doesn't allow AI." |
| "How do you know a recommendation is right?" | "Each one shows its evidence, the next step and **how to measure success**. We treat it as a hypothesis and confirm it with the measurement or an A/B test." |
| "What if data is missing?" | "We show *unavailable*, never zero, and the Summary lists which export would fill the gap." |
| "How long to set up a new client?" | "Enter the website: brand, industry and pages are read automatically. Upload the exports. A demo-ready workspace takes minutes, not weeks." |
| "Why do Unity counts differ from Responsys counts?" | "Responsys counts **messages sent**, so one person can receive many. Unity counts **people**. We label both clearly so nobody mixes them up." |
| "Why is open rate not the main KPI?" | "Privacy features, like Apple Mail, open emails automatically, which inflates opens. We focus on clicks, conversions and pipeline, and we note the open-rate caveat." |
| "What about GDPR or privacy?" | "Customer data stays in the client's Oracle. We store exported metrics per client, with audit logs, and every profile lookup is logged." |
| "Can it use the client's products?" | "Yes, as an option. A product catalogue from the client's feed can be switched on for product blocks in emails. We kept it off for now so the prototype stays simple." |
| "What did *you* build vs the team lead?" | "Responsys is the team lead's application, kept unchanged. The platform around it (accounts, branding, Eloqua, Unity, Infinity, website content, AI guardrails) is the new part, built to plug into it." |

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
> The client's own brand and website drive the content in every channel.
> The next step is a pilot with one brand: connect the live feeds and measure the uplift over one campaign cycle."

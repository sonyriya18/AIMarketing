# Meeting walkthrough script

## How to use this script

The normal text is what you **say**. The grey **ON SCREEN** boxes tell you what to click or show. Speak slowly and pause after each section. The full walkthrough takes about 25 to 30 minutes. If time is short, use sections 1 to 5, 9, 13 and 14.

---

## 1. Opening

Good morning, everyone, and thank you for your time today.

Today I'd like to walk you through a **prototype** we have built. We call it the **CX Marketing AI Intelligence and Activation Hub**.

Before I start, I want to be clear about what this is. This is a working prototype. It runs on our laptop with sample data and with the clients' real websites. It is not yet connected to the live Oracle accounts, and it does not send anything to customers. Everything it creates is a draft for review. Connecting it to live Oracle is the next phase.

So why did we build this?

Most of our clients use more than one Oracle marketing tool: Responsys, Eloqua, Unity and Infinity. Each tool has its own data, its own reports and its own login. Today, a lot of our team's time goes into collecting numbers from these tools and putting them together. Very little time is left to actually act on them.

Our idea is simple: one place, on top of all four Oracle tools, that shows **what needs attention, why it matters, and what to do next**, and then helps us build the email, the audience or the journey.

We followed three principles while building it. First, every number can be traced back to its source. Second, the AI is never allowed to invent facts. Third, nothing goes live without a person approving it.

---

## 2. Agenda

Let me quickly share how I'll go through it.

I'll start with how we choose a client and the home page. Then I'll show how the content follows the client's own website. After that, I'll go through each of the four Oracle applications one by one: Eloqua, Unity, Infinity and Responsys. Then I'll show how work is reviewed and approved. And I'll close with what the prototype covers today and what comes next.

Please feel free to stop me at any point with questions.

---

## 3. Signing in and choosing the client

[Show the sign-in page, then the "Choose your account" page.]

This is the first screen after signing in. Here we choose which client we are working for. In the prototype we have Endeavour Group, Amil Dental, and an option called "Other account", where we can enter any company's website.

We built it this way because our team works for several clients. Each client's data is kept completely separate. This is enforced in the database itself, not just hidden on the screen, so one client can never see another client's data.

[Choose Endeavour Group, or Other account and enter the website.]

Once I choose a client, everything changes to that client: the logo, the brand colours, the industry and the website links. For example, if I'm working on Amil Dental, an email will never show Dan Murphy's wine by mistake.

When I choose "Other account" and enter a website, the platform reads the website and picks up the logo, the main brand colour, the industry and the key pages. So we can set up a new client in minutes, without manual work.

---

## 4. The home page

[Show the Home page.]

This is the home page for the client. Let me explain the three main parts.

[Point at the app cards.]

First, the application cards. The client sees only the Oracle tools they subscribe to. This is a single entry point, so the team doesn't need four different logins.

[Point at "What needs attention".]

Second, "What needs attention". Think of this as the morning briefing. It takes the most important findings from every application and ranks them using a fixed priority rule that we publish. So nobody has to wonder why one item comes before another. For example, a high bounce rate in Eloqua is ranked above a small drop in opens, because bounces damage the sender reputation for all future emails.

[Point at "Your work queue".]

Third, "Your work queue". This shows what is waiting for me or my team: drafts to approve, action plans and investigations. The idea is that a finding should not just sit on a dashboard. It should become a task that someone owns.

---

## 5. Content that follows the client's website

[Stay on the home page. Point at the client's logo and name at the top.]

Before we go into the applications, one important point about content.

We don't ask the team to type brand details into every tool. The platform reads the client's official website and uses it everywhere: the logo, the brand colours, the industry, the key pages and the website links.

So when we build an email in Eloqua or a campaign in Responsys, it already looks and sounds like the client. For example, for Endeavour Group the emails use their navy brand, their own website links and the responsible-service wording that a drinks company needs.

And in Responsys, for campaigns like Welcome or Re-engagement, the platform can include an offer that is published on the client's website. It copies the offer in its original words, links back to the official page, and asks us to confirm the terms before it is used. So we never promise something the website doesn't offer.

---

## 6. Eloqua

[Open the Eloqua application.]

Now let me move into the applications, starting with Eloqua.

Eloqua is Oracle's tool for B2B marketing, meaning marketing to businesses. In B2B, success is not just an open or a click. It is about turning a click into a lead, the lead into a sales opportunity, and the opportunity into revenue. So our Eloqua section is built around that journey from campaign to revenue.

[Point at the tabs.]

At the top you can see six tabs: Summary, AI Simulator, Analyze, Compare, the Builder and Ask AI. Unity and Infinity have the same six tabs. We did this on purpose, so that the team learns the platform once and can use it for every tool.

### Summary

[Open Summary.]

The Summary is the health check for this client's Eloqua data.

At the top we have the top recommendations. Each recommendation shows three things: the evidence behind it, the next step to take, and how we will measure whether it worked.

Below that are the measures, like delivery rate, unique click rate and unsubscribe rate. Any number here can be clicked to see its formula and the records behind it. When data is missing, we show "unavailable", never zero, because a fake zero can lead to a wrong decision.

We also show which data would make the assessment stronger, so the client knows exactly which export to give us next.

For example, for open rate we add a note that privacy features, such as Apple Mail, can open emails automatically and inflate the number. So the team doesn't celebrate an improvement that isn't real.

### Analyze

[Open Analyze Campaign / Nurture and select one campaign.]

Analyze lets us look at one campaign in detail. The reason this matters is that an overall average can hide a problem. For example, the overall click rate may look fine at 3 percent, while one webinar invitation is only at 0.8 percent. Here we find it, and the recommendation tells us what to check first.

### Compare

[Open Compare Campaigns and pick two or three campaigns.]

Compare puts two to four campaigns side by side. But it does one more thing that most dashboards don't. It first checks whether the comparison is fair. In this "Comparability" section, it lists the differences in audience, time period and definitions.

For example, if campaign A went to loyal customers and campaign B went to new leads, A will naturally have a higher click rate. That tells us about the audience, not about the email. So the platform does not declare a winner when the comparison isn't fair.

### AI Simulator

[Open AI Simulator.]

The AI Simulator answers "what if" questions for planning. The measured values, like the number of delivered emails and the current click rate, are filled in automatically from the data. Then we enter our own assumptions.

In Eloqua, the simulator follows the B2B pipeline. Let me give an example. Say we delivered 10,000 emails, and we believe a better subject line could take the click rate from 2 percent to 3 percent. That's 100 extra people clicking. If 20 percent of them fill the form, that's 20 new leads. If a quarter of those become opportunities, that's 5. With a 20 percent win rate, that's one extra deal. And if an average deal is 50,000 dollars, that one percentage point could be worth 50,000 dollars.

I want to be clear that this is a planning tool. The result is clearly labelled as hypothetical. It doesn't change any Oracle data, and it is never shown as a real result. But it makes our assumptions visible and saved, so later we can check whether they were realistic.

[Open "Experiment sample-size calculator".]

There is also a small calculator here for A/B tests. It tells us how many people we need in each group before we can trust a result. This stops us from declaring a winner based on too few people.

### Email Builder

[Open Email Builder. Choose "Start from" → one of the client's templates, for example "Endeavour Group – welcome".]

Now the Email Builder. Here we create the actual email, in the client's own brand: their logo, their colours and their website links. In the preview you can see the email exactly as the customer will see it.

I've just started this email in one click from a template made for this client. I can add headings, text, buttons, images and columns, and change the subject line and the preview text.

[Point at the Checks panel.]

This "Checks" panel is our safety net before anything goes for review. It checks, for example, that the subject line isn't too long, that the email has a clear call-to-action button, that every link and image is secure, and that images have alternative text for accessibility.

[Open "Refine with AI" and click "Make the tone friendlier".]

Now let me show the AI. I can ask it to improve the email, for example to make the tone friendlier. The AI works like a copywriter. It can improve the words, but it is not allowed to change the links. And if the AI tries to add a number that isn't in our email or our sources, the system rejects it.

[Choose "Start from" → "Compare plans – from the official website".]

The platform also reads the client's official website. For Amil Dental it finds the plans published there, with their prices: for example Dental Bronze Doc PF "a partir de R$42,42 por mês/vida". One click gives a "compare our plans" email with three plan cards, each with its own button to the official plan page. Under the cards it says the date the prices were read, so nobody sends an old price.

[Click "Add member benefit". Point at the warning in the Checks panel.]

Amil also publishes benefits for existing members, such as Desconto Farmácia. If we add one, the Checks panel warns: send this email only to current members, never to prospects.

For Endeavour Group the same start gives an "our brands" email with brand cards: ALH, BWS, Dan Murphy's and the others, each linking to its brand page. There are no prices and no drink offers, because of the alcohol marketing rules.

When we're happy, we save the email as a draft. Nothing is sent from here.

### Nurture Program Builder

[Open "Nurture Program Builder".]

In B2B, one email rarely closes a deal. Clients use nurture programs: a series of emails over several weeks that warm up a lead.

Here we can design that program: the entry point, the emails, the waiting time, and decisions like "did they open?" or "did they click?". The emails use the client's brand.

What makes this useful is that the platform shows how many contacts we expect at each step, using this client's own open and click rates, not industry averages. For example, if 5,000 HR managers enter a program for Amil Dental's corporate dental plans, we can see how many will reach the second and third emails. If only a few people reach the end, we redesign it before anyone builds it in Eloqua.

[Click "Use Amil Dental template", then the "Compare plans" step.]

When the client's website publishes plans, the program gets an extra "Compare plans" email two days after the first one, with the plan cards from the website. The prices are copied, not typed, so they can't be changed by mistake.

### Ask Eloqua AI

[Open Ask Eloqua AI and type: "Which campaign had the highest unsubscribe rate, and what should we test?"]

Finally, Ask AI. Here anyone in the team can ask a question in plain English.

The important point is that the AI answers only from this client's data and the playbooks the client has approved. Every number in the answer comes from the evidence. If the AI writes a number that isn't in the evidence, the answer is rejected. So it can explain and summarise, but it cannot make things up.

---

## 7. Unity

[Switch to Unity.]

Next is Unity. Unity is Oracle's Customer Data Platform. Its job is to bring each customer's data together into one profile. So the main question in Unity is: do we have the right customers, and can we actually reach them?

The tabs are the same as in Eloqua, so I'll focus on what is different here.

### Audience Builder

[Open Audience Builder.]

In the Audience Builder, we can describe the audience we want in plain English. For example: "members who bought red wine in the last 90 days but haven't opened an email in 30 days". The platform matches this to the fields this Unity data actually has, and shows how many people match. Then we save it as a draft. Nothing is created in Unity directly.

[Scroll to "Who gets which offer".]

Below that, the platform suggests who should get which offer, based on the client's website. For Amil Dental: people looking at personal plans get the personal plan cards, people looking at business plans get the business plan cards, and current members get the member benefits. Member benefits never go to prospects. For Endeavour Group it suggests "Brand explorers": people who visited a brand page.

### Who can really be reached

[Show the activation plan for an audience.]

This is one of the most practical screens. An audience of 100,000 people means nothing if only 30,000 of them can legally be contacted.

So here we show how many people can be reached by email, by SMS, or on any channel, and which channel we recommend. Most importantly, we show why the others can't be reached: no email address, consent denied, consent expired, or missing data.

For example, if 6,000 people can't be reached because their consent has expired, that is a clear opportunity for a re-permission campaign.

### Customer profile and identity

[Open "Customer profile".]

The customer profile shows one person across all their linked records: their details, their consent and the audiences they belong to. Because this is personal data, every lookup is recorded in the audit log.

[Open "Identity flow".]

The identity flow shows how records from different sources are joined into one profile. If this joining is weak, every audience built on top of it will be wrong, so this is an important quality check.

### Unity AI Simulator

[Open AI Simulator.]

In Unity, the simulator answers a different question: how many more people could we reach if we fix our data and consent?

For example, if 30,000 people are reachable today, and 8,000 are blocked only because of missing fields, fixing half of those adds 4,000 reachable people, without spending anything on finding new customers. This helps the client justify a data-quality project in business terms.

---

## 8. Infinity

[Switch to Infinity.]

Now Infinity. Infinity is Oracle's website and app analytics tool. The key question here is: where do visitors drop off, and what can we do about it?

### Analyze Journey

[Open Analyze Journey and "Configure a journey".]

Here we can build a journey, for example: home page, then product page, then add to cart, then checkout, within a time window. We build these funnels only from events with a timestamp, never from report totals, because only events tell us the real order in which people did things.

### Journey flow and Journey What-If

[Open Journey Flow, then "Journey What-If".]

The journey flow shows how visitors move between pages, and which pages to look at first, meaning the pages where most visitors leave. We only flag pages with enough traffic, so we don't react to a page with five visits.

In Journey What-If, we can see the measured funnel step by step. We can improve one step and see how many more conversions it could bring. The AI then suggests what to test on that step. These suggestions are clearly labelled as ideas to test, not facts. We measure again after every change.

### Infinity AI Simulator

[Open AI Simulator.]

And in Infinity, the simulator is about conversions. For example, with 20,000 sessions, moving the conversion rate from 2 percent to 2.5 percent gives 100 extra conversions. With an average order of 80 dollars, that is 8,000 dollars in hypothetical value.

---

## 9. Responsys

[Switch to Responsys.]

Finally, Responsys. Responsys is Oracle's tool for consumer marketing at scale: personalised emails and journeys for retail and consumer brands.

I want to mention that the Responsys module is the application our team lead built. We have kept it exactly as it is, and we have an automatic check that confirms the code is unchanged. What the platform adds around it is the client account, the logo and the brand. Its tabs appear in the same top bar, so it still feels like one product.

### Summary

[Open Summary.]

The Summary gives the account-level performance, with an AI summary of what is working and what isn't.

[Point at "Send relevant offers to the right audience".]

The Summary also says what the official website publishes. For Amil Dental: 8 plan cards, in two listings, "Para você, CPF" for people and "Para sua empresa, CNPJ" for companies, and which benefits are for members only. The next step is to add them in the AI Simulator.

### AI Simulator

[Open AI Simulator.]

The Responsys AI Simulator is different from the one in Eloqua, and that is intentional.

In Responsys we are sending to consumers, and the goal is results from the campaign itself. So this simulator is a complete campaign planner in seven steps.

[Scroll through the steps as you speak.]

Step one is the AI marketing strategy. It ranks strategies such as Win-back, Cart Recovery, Retention and Loyalty, and Re-engagement, based on this client's actual results.

Step two is the recommended audience. It shows the number of messages, after removing people who opted out.

Step three shows what this audience will receive.

Step four shows the journey as a Responsys Program, clearly marked as proposed and not deployed.

Step five recommends campaigns and email templates. We choose one campaign and its template.

Step six is the simulation. We choose a past campaign as the baseline, the audience size, and the launch day and time.

And step seven shows the expected opens, clicks and conversions for this send, clearly marked as an estimate, not a forecast.

So, to explain the difference simply: Eloqua is B2B, so its simulator follows the long road from click to revenue. Responsys is consumer marketing, so its simulator plans the whole campaign, from strategy to send.

### Creating the campaign

[In step five, choose a campaign and its template. Then click "Create campaign".]

From the simulator we choose one of the recommended campaigns and its email template, and click "Create campaign". The campaign builder opens in the client's brand, with the content already written for this client.

[If the campaign is Welcome or Re-engagement, show "Include a published website offer".]

For campaigns like Welcome, Re-engagement, Win-back or Retention, we can include an offer published on the client's website. It is copied in the original words, and we tick a box to confirm we have checked the terms.

[For Amil Dental, choose "Website plan cards: Para você, CPF (3)" in the dropdown and tick the box. Then show "Website plan cards: Para sua empresa, CNPJ (5)".]

[For Endeavour Group, open the same dropdown: choose "Website news cards: latest articles (4)" and tick the box. Say: "Accounts without plans get cards from their own website too: the latest news, their brands and key pages, with no prices."]

For Amil Dental, the tool reads the plans published on amildental.com.br: Dental Bronze Doc PF from R$42,42, Prata Clareia PF from R$75,65 and Ouro Orto PF from R$111,77 per month per person. The business plans are there too, for example Dental Bronze Doc "Mensais a partir de R$22,06 por pessoa", with the price for each group size, like "2 a 29 pessoas: R$26,90". We can include one listing's plan cards, all eligible offers, or just one plan. Member-only offers, like Invisalign, are shown but greyed out, because a re-engagement campaign goes to inactive prospects, not members. Once we tick the box, both email layouts show the plan cards, and each card's button opens the official plan page. For Endeavour Group the website offers are for members only, so the email keeps its normal content.

[Point at the preview, then "Copy RPL" and "Download .htm".]

And we can copy the RPL code or download the HTML. RPL is Responsys's own personalisation language, so this output is ready for Responsys.

For example, for Endeavour Group: the strategy says win back members who haven't bought in 90 days. We remove the opt-outs, plan the send for Thursday evening before the weekend, and the email comes out in Endeavour Group's brand, ready for review.

### Analyze, Compare and Ask AI

Responsys also has Analyze Campaign, Compare Campaigns and Ask AI, which work in the same spirit as the other applications. One nice detail: Ask AI remembers the last simulator plan, so we can ask, "Is this plan realistic compared to our best campaign?"

---

## 10. Review, approval and follow-up

[Open "Follow-up" → Drafts.]

Now let me show how the work is controlled.

Everything we create, whether an email, an audience or a program, is saved as a draft. A draft must be approved by **another person** with approval rights. Nobody can approve their own work. This is the four-eyes principle.

[Open Action plans, then Investigations.]

Action plans turn a recommendation into a task with an owner. Investigations are for problems where we don't know the cause yet. Here we list the possible reasons as hypotheses, not as facts, and the next checks to make.

We can also combine evidence from two applications. For example, if we link the Eloqua campaign code to the Infinity campaign code, one investigation can show that the email got good clicks, but the landing page lost most of the visitors. Neither tool alone would show that.

[Open Reports and Notifications.]

Reports saves an assessment, so monthly reviews use the same definitions every time. Notifications is an internal inbox for new findings.

---

## 11. Data and connections

[Open "Data & connections".]

This is where data comes in. In the prototype, we upload exports from the Oracle tools. Every upload is saved as a fixed snapshot. So when new data arrives, old reports never change. If someone asks in March what we knew in January, we can show exactly that.

The Oracle connection screens are already built, with clear stages: configured, connectivity tested, reconciled with a sample, and validated in production. The live connection is the next phase.

We can also upload the client's approved playbooks, which the AI is allowed to quote. Uploaded text is always treated as information, never as instructions, which protects the AI from being manipulated.

---

## 12. How we use AI, and how we keep it safe

Let me summarise how AI is used in this prototype, because this is a common question.

We use exact formulas for all numbers, rates and funnels. AI is not used for calculations, because numbers must be exact and auditable.

We use clear, published rules for the recommendations, such as "sold out but still visited". So we can always explain why something was flagged.

We use AI where it is strongest: writing and improving emails, summaries, answers and strategy text.

And we have guardrails around it. The AI cannot invent numbers, cannot change links, and treats documents as information only. If a client doesn't allow AI, the platform still works fully with the rules and formulas.

---

## 13. What the prototype covers today, and next steps

To be transparent, let me share what this prototype does today and what it doesn't do yet.

Today, it works on exported data and on the client's real website. The engagement numbers in this demo are sample data. It creates drafts only, and does not send anything to Oracle.

For the next phases, we propose three steps.

Phase two: connect to the live Oracle accounts, and add a "Send to Oracle" step that only works after approval.

Phase three: make it more personal and predictive. That means connecting the client's product list so emails can show products picked for each customer, predicted scores such as who is likely to buy or likely to leave, and automatic back-in-stock and price-drop emails.

And our suggestion is to start with a pilot for one brand: connect the live data and measure the results over one campaign cycle.

---

## 14. Closing

To sum up: we took four separate Oracle tools and gave the team one place to see what matters, understand why, and act on it.

Every number is traceable. The AI helps us write, but it never invents facts. And nothing goes live without approval. And the client's own brand and website drive the content in every channel.

Thank you. I'm happy to take any questions.

---

## 15. Answering questions in the meeting

Short spoken answers for likely questions.

**If someone asks, "Is this connected to Oracle?"**

"Not yet. This is a prototype on exported data. The connection screens are already built, and connecting the live accounts is the next phase, with an approval step before anything is sent."

**If someone asks, "Can the AI make mistakes?"**

"It can write wording that isn't perfect, which is why a person approves every draft. But it cannot invent numbers or change links. The system blocks that, not just the instructions we give the AI."

**If someone asks, "Why not just use Oracle's own reports?"**

"Oracle's reports are very good inside each tool. What we add is the layer across the tools: one priority list, evidence from more than one tool, and the next action. And we keep the client's brand consistent everywhere."

**If someone asks, "Why are the simulators different in each app?"**

"Because each tool answers a different business question. Eloqua is about pipeline and revenue. Unity is about how many people we can reach. Infinity is about website conversions. And Responsys is about planning and running a consumer campaign. So each simulator is built for that question."

**If someone asks, "Are these real client numbers?"**

"No. The engagement numbers are sample data for the demo. The client's brand and website are real."

**If someone asks, "How long does it take to set up a new client?"**

"We enter the website, and the brand, industry and key pages are picked up automatically. Then we upload the exports from the Oracle tools. A demo-ready setup takes minutes."

**If someone asks something you don't know:**

"That's a good question. Let me confirm the exact detail and come back to you today."

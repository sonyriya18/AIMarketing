// Industry profiles for accounts added as "Other account". The industry is detected from what the
// official website says (description, headings, page names), never guessed from the name alone.
// Each profile gives the words, journeys, guide steps, legal line and recommendations that fit the
// business, with {n} replaced by the account name. No prices, offers or claims are invented: the
// copy points people to the official website for details.
// This file is self-contained and kept identical in the platform (shared/industry.ts) and in
// Responsys (responsys/shared/business/industry.ts); a platform test checks they match.

export type IndustryKey =
  | "insurance"
  | "banking"
  | "retail"
  | "telco"
  | "health"
  | "education"
  | "travel"
  | "energy"
  | "software"
  | "general";

export type JourneyKey =
  | "engagement"
  | "revenue"
  | "welcome"
  | "retention"
  | "hygiene"
  | "reengage"
  | "cart"
  | "winback";

/** [initial campaign, follow-up campaign, purpose, follow-up purpose, call to action] */
export type JourneyCopy = [string, string, string, string, string];

export interface IndustryProfile {
  key: IndustryKey;
  label: string;
  /** Who receives the messages (plural), e.g. "policyholders". */
  people: string;
  /** What the business offers, e.g. "insurance cover". */
  offering: string;
  /** The main conversion, e.g. "get a quote". */
  action: string;
  journeys: Record<JourneyKey, JourneyCopy>;
  /** Three guide steps for practical-guide emails. */
  guide: [string, string, string];
  /** Extra legal line for emails ("" when none). */
  legal: string;
  /** Marketing strategies proposed for this business (name, goal, two actions). */
  strategies: { key: JourneyKey; name: string; goal: string; actions: [string, string] }[];
  /** Recommendations for website pages, audiences and email programs. */
  tips: { web: string; audience: string; email: string };
  /** Sample campaign and audience names (Eloqua, Unity, Infinity samples). */
  samples: {
    campaigns: [string, string, string, string, string, string];
    events: [string, string, string];
    audiences: [string, string, string, string];
    funnel: [string, string, string, string];
  };
}

const P = (p: Omit<IndustryProfile, "key">, key: IndustryKey): IndustryProfile => ({ key, ...p });

export const INDUSTRIES: Record<IndustryKey, IndustryProfile> = {
  insurance: P(
    {
      label: "Insurance",
      people: "policyholders",
      offering: "insurance cover",
      action: "get a quote",
      journeys: {
        engagement: ["Cover That Fits Your Life With {n}", "Your {n} Guide to Choosing Cover", "Introduce the {n} range of cover and invite opted-in contacts to explore their cover options.", "Send a short cover-comparison guide to contacts who have not clicked.", "Explore cover options"],
        revenue: ["Get a Quote From {n} in Minutes", "Questions About Your {n} Quote?", "Invite qualified, opted-in prospects to get a quote online.", "Answer common quote questions for prospects who have not bought a policy.", "Get a quote"],
        welcome: ["Welcome to {n}: Your Policy Is Ready", "Getting the Most From Your {n} Policy", "Welcome new policyholders and show where to find their policy documents and how to claim.", "Send the scheduled guide to managing a policy online.", "View your policy"],
        retention: ["Your {n} Renewal Is Coming Up", "Review Your Cover Before You Renew", "Remind policyholders before renewal and invite them to review their cover.", "Help policyholders who have not reviewed their cover check it still fits.", "Review your renewal"],
        hygiene: ["Keep Your {n} Details Up to Date", "Confirm How {n} Contacts You", "Ask opted-in policyholders to confirm their contact details and preferences.", "Share preference guidance only after a verified update.", "Update your details"],
        reengage: ["Still Covered for What Matters?", "A Quick {n} Cover Check", "Invite consented, inactive contacts to check their cover with {n}.", "Offer a short cover check only after renewed click activity.", "Check your cover"],
        cart: ["Finish Your {n} Quote", "Need Help With Your Quote?", "Remind people after a tracked quote start without a purchased policy.", "Offer quote help to people who have not finished.", "Return to your quote"],
        winback: ["Come Back to {n}", "See How {n} Can Cover You Today", "Invite former policyholders with current consent to see current cover options.", "Send a cover guide to eligible former policyholders who have not returned.", "See cover options"],
      },
      guide: ["Check what is and is not covered", "Compare the cover options on the official website", "Read the policy documents before you decide"],
      legal: "Insurance is subject to terms, conditions, limits and exclusions. Consider the Product Disclosure Statement and Target Market Determination on the official website before deciding.",
      strategies: [
        { key: "revenue", name: "Quote-to-Policy Conversion", goal: "Turn started quotes into purchased policies.", actions: ["Trigger a reminder after a tracked quote start without purchase.", "Test a clear 'Return to your quote' call to action."] },
        { key: "retention", name: "Renewal Retention", goal: "Keep policyholders at renewal time.", actions: ["Send a renewal reminder 30 days before the renewal date.", "Invite policyholders to review their cover, with a link to their policy."] },
        { key: "engagement", name: "Cross-Cover Discovery", goal: "Introduce related cover to existing policyholders.", actions: ["Target car policyholders with home cover information (and the other way round).", "Measure clicks before expanding the audience."] },
        { key: "welcome", name: "New Policyholder Onboarding", goal: "Help new policyholders find documents and know how to claim.", actions: ["Send a welcome on day 1 with policy documents.", "Follow up on day 7 with how to make a claim."] },
      ],
      tips: {
        web: "Show what is covered, the excess and a link to the policy documents where people choose cover.",
        audience: "Check each person's policy status and renewal date before sending renewal messages.",
        email: "Mention that terms, limits and exclusions apply, and link to the Product Disclosure Statement.",
      },
      samples: {
        campaigns: ["{n} cover webinar invitation", "{n} policy update", "New policyholder welcome nurture", "{n} monthly newsletter", "Renewal reminder campaign", "Win back lapsed policyholders"],
        events: ["{n} cover Q&A webinar", "Customer roadshow", "Year-end renewal webinar"],
        audiences: ["Policyholders with marketing consent", "Lapsed policyholders", "Quote starters, partial export", "SMS renewal reminder audience"],
        funnel: ["Cover page viewed", "Quote started", "Quote details completed", "Policy purchased"],
      },
    },
    "insurance",
  ),
  banking: P(
    {
      label: "Banking and finance",
      people: "customers",
      offering: "banking products",
      action: "apply online",
      journeys: {
        engagement: ["Banking That Works for You With {n}", "Your {n} Guide to Everyday Banking", "Introduce {n} banking products to opted-in contacts.", "Send a short product guide to contacts who have not clicked.", "Explore banking options"],
        revenue: ["Apply Online With {n}", "Questions Before You Apply?", "Invite qualified, opted-in prospects to start an application online.", "Answer common application questions for prospects who have not applied.", "Start your application"],
        welcome: ["Welcome to {n}", "Set Up Your {n} Account in a Few Steps", "Welcome new customers and help them set up online and app banking.", "Send the scheduled set-up checklist.", "Set up your account"],
        retention: ["Make the Most of Your {n} Account", "Ways {n} Can Help You Save", "Share useful account features with verified customers.", "Continue with saving and security tips.", "Explore account features"],
        hygiene: ["Keep Your {n} Details Secure and Up to Date", "Confirm How {n} Contacts You", "Ask customers to confirm contact details through secure online banking.", "Share preference guidance after a verified update.", "Update your details"],
        reengage: ["We Are Here When You Need Us", "A Quick Check-in From {n}", "Invite consented, inactive customers to revisit their banking options.", "Offer a next-step guide only after renewed click activity.", "See what's new"],
        cart: ["Finish Your {n} Application", "Need Help With Your Application?", "Remind people after a tracked application start without submission.", "Offer application help to people who have not submitted.", "Continue your application"],
        winback: ["See What Is New at {n}", "A Guide to Banking With {n} Again", "Invite former customers with current consent to see current products.", "Send a product guide to eligible former customers.", "See current products"],
      },
      guide: ["Check eligibility and fees on the official website", "Compare the options that suit you", "Apply securely online or in the app"],
      legal: "Fees, charges, terms, conditions and eligibility criteria apply. We never ask for passwords or one-time codes by email.",
      strategies: [
        { key: "cart", name: "Application Completion", goal: "Help people finish applications they started.", actions: ["Trigger a reminder after a tracked application start.", "Offer help or a call-back for applicants who stall."] },
        { key: "welcome", name: "New Customer Activation", goal: "Get new customers active in online and app banking.", actions: ["Send set-up steps on day 1.", "Follow up on day 5 if the app is not yet used."] },
        { key: "engagement", name: "Product Discovery", goal: "Introduce relevant products to existing customers.", actions: ["Target customers by product holding and consent.", "Measure clicks before expanding the audience."] },
        { key: "hygiene", name: "Security and Data Quality", goal: "Keep contact details current and messages trusted.", actions: ["Ask for detail updates only through secure online banking.", "Remove bounced addresses before the next send."] },
      ],
      tips: {
        web: "Put eligibility, fees and the 'Apply' button early on product pages; save progress in long applications.",
        audience: "Respect product holdings and hardship flags; never target customers in hardship with sales messages.",
        email: "Never ask for passwords or codes, and link only to the official website.",
      },
      samples: {
        campaigns: ["{n} money webinar invitation", "{n} product update", "New customer welcome nurture", "{n} monthly newsletter", "Online application campaign", "Win back inactive customers"],
        events: ["{n} money matters webinar", "Customer roadshow", "Year-end planning webinar"],
        audiences: ["Customers with marketing consent", "Inactive customers", "Applicants, partial export", "SMS reminder audience"],
        funnel: ["Product page viewed", "Application started", "Details completed", "Application submitted"],
      },
    },
    "banking",
  ),
  retail: P(
    {
      label: "Retail",
      people: "shoppers",
      offering: "products",
      action: "shop online",
      journeys: {
        engagement: ["New at {n} This Week", "Your {n} Guide to What's New", "Show opted-in shoppers what is new in the {n} range.", "Send a short pick of popular items to shoppers who have not clicked.", "Shop what's new"],
        revenue: ["Find Your Next Favourite at {n}", "Need Help Choosing?", "Guide opted-in shoppers to the categories they browse most.", "Answer common product questions for shoppers who have not bought.", "Shop now"],
        welcome: ["Welcome to {n}", "Get to Know {n}", "Welcome new subscribers and show the main ranges and services.", "Send the scheduled introduction to delivery, returns and stores.", "Start shopping"],
        retention: ["Thanks for Shopping With {n}", "Picked for You by {n}", "Thank recent buyers and suggest related ranges.", "Follow up with care tips and related products.", "See related products"],
        hygiene: ["Choose What {n} Sends You", "Confirm Your {n} Preferences", "Ask opted-in shoppers to choose the topics and frequency they want.", "Share preference guidance after a verified update.", "Update preferences"],
        reengage: ["It's Been a While: See What's New at {n}", "Still Interested in Hearing From {n}?", "Invite consented, inactive shoppers to see what is new.", "Offer a next-step guide only after renewed click activity.", "See what's new"],
        cart: ["You Left Something in Your Cart", "Your {n} Cart Is Still Waiting", "Remind shoppers after a tracked cart without an order.", "Send a second reminder to shoppers who have not ordered.", "Return to your cart"],
        winback: ["We Miss You at {n}", "Come Back and See What's New", "Invite former shoppers with current consent to see the latest range.", "Send a guide to eligible former shoppers who have not returned.", "Shop the latest range"],
      },
      guide: ["Browse the range on the official website", "Check delivery and returns information", "Choose click-and-collect or delivery"],
      legal: "Products and availability may vary by store and online. See the official website for delivery, returns and terms.",
      strategies: [
        { key: "cart", name: "Cart Recovery", goal: "Recover orders from abandoned carts.", actions: ["Send a reminder 1–4 hours after a tracked cart.", "Send a second reminder after 24 hours."] },
        { key: "retention", name: "Repeat Purchase", goal: "Turn first-time buyers into repeat shoppers.", actions: ["Suggest related ranges after delivery.", "Time the next message to the usual buying cycle."] },
        { key: "engagement", name: "New Range Launch", goal: "Drive visits to new and seasonal ranges.", actions: ["Segment by browsed categories.", "Test hero image versus product grid."] },
        { key: "winback", name: "Lapsed Shopper Win-back", goal: "Bring back shoppers who have not bought recently.", actions: ["Target shoppers with no order in 180 days and current consent.", "Test a 'what's new' message before any offer."] },
      ],
      tips: {
        web: "Put price, stock and delivery information above the fold on product pages; offer guest checkout.",
        audience: "Build audiences from browsed categories and last order date, with current consent.",
        email: "Lead with the product, keep one clear 'Shop now' button and show delivery information.",
      },
      samples: {
        campaigns: ["{n} style webinar invitation", "{n} new range update", "New shopper welcome nurture", "{n} monthly newsletter", "Seasonal range launch", "Win back lapsed shoppers"],
        events: ["{n} live shopping event", "Store event", "Year-end sale preview"],
        audiences: ["Shoppers with marketing consent", "Lapsed shoppers", "Cart abandoners, partial export", "SMS promotion audience"],
        funnel: ["Product page viewed", "Added to cart", "Checkout started", "Order placed"],
      },
    },
    "retail",
  ),
  telco: P(
    {
      label: "Telecommunications",
      people: "customers",
      offering: "mobile and internet plans",
      action: "choose a plan",
      journeys: {
        engagement: ["Stay Connected With {n}", "Your {n} Guide to Plans", "Introduce {n} mobile and internet plans to opted-in contacts.", "Send a plan-comparison guide to contacts who have not clicked.", "Explore plans"],
        revenue: ["Find the Right {n} Plan", "Questions About Choosing a Plan?", "Guide qualified, opted-in prospects to compare plans online.", "Answer common plan questions for prospects who have not joined.", "Compare plans"],
        welcome: ["Welcome to {n}", "Get Set Up With {n}", "Welcome new customers and show how to activate and use the app.", "Send the scheduled set-up checklist.", "Activate your service"],
        retention: ["Get More From Your {n} Plan", "Check Your Usage With {n}", "Help customers use their plan and check usage.", "Follow up with app and add-on information.", "Check your usage"],
        hygiene: ["Keep Your {n} Details Up to Date", "Confirm How {n} Contacts You", "Ask customers to confirm contact details and preferences.", "Share preference guidance after a verified update.", "Update your details"],
        reengage: ["See What's New at {n}", "A Quick Plan Check From {n}", "Invite consented, inactive customers to check their plan fits.", "Offer a plan check only after renewed click activity.", "Check your plan"],
        cart: ["Finish Your {n} Order", "Need Help Completing Your Order?", "Remind people after a tracked plan order start without completion.", "Offer order help to people who have not finished.", "Complete your order"],
        winback: ["Come Back to {n}", "See Today's {n} Plans", "Invite former customers with current consent to see current plans.", "Send a plan guide to eligible former customers.", "See current plans"],
      },
      guide: ["Compare plans on the official website", "Check coverage at your address", "Order online and activate in the app"],
      legal: "Plan inclusions, coverage and speeds vary. See the Critical Information Summary on the official website.",
      strategies: [
        { key: "cart", name: "Order Completion", goal: "Help people finish plan orders they started.", actions: ["Trigger a reminder after a tracked order start.", "Offer chat help for stalled orders."] },
        { key: "retention", name: "Contract-End Retention", goal: "Keep customers near the end of their contract.", actions: ["Send a plan check 30 days before contract end.", "Show the plans that match their usage."] },
        { key: "welcome", name: "Activation Onboarding", goal: "Get new customers activated and using the app.", actions: ["Send activation steps on day 1.", "Follow up if the service is not active by day 3."] },
        { key: "engagement", name: "Plan Upgrade Discovery", goal: "Introduce better-fitting plans to heavy users.", actions: ["Target customers near their data limit.", "Measure clicks before expanding."] },
      ],
      tips: {
        web: "Show coverage checks and plan comparisons before the order form.",
        audience: "Use contract end date and usage, with consent, to time plan messages.",
        email: "Link to the Critical Information Summary and keep plan details on the website.",
      },
      samples: {
        campaigns: ["{n} plans webinar invitation", "{n} network update", "New customer welcome nurture", "{n} monthly newsletter", "New plan launch", "Win back former customers"],
        events: ["{n} plans Q&A webinar", "Store event", "Year-end plans webinar"],
        audiences: ["Customers with marketing consent", "Former customers", "Order starters, partial export", "SMS reminder audience"],
        funnel: ["Plan page viewed", "Plan chosen", "Order started", "Order completed"],
      },
    },
    "telco",
  ),
  health: P(
    {
      label: "Health",
      people: "members",
      offering: "health services",
      action: "book an appointment",
      journeys: {
        engagement: ["Caring for Your Health With {n}", "Your {n} Health Guide", "Share official {n} health-service information with opted-in contacts.", "Send a short service guide to contacts who have not clicked.", "Explore our services"],
        revenue: ["Book With {n}", "Questions Before You Book?", "Guide opted-in contacts to book or enquire online.", "Answer common booking questions for contacts who have not booked.", "Book online"],
        welcome: ["Welcome to {n}", "Getting Started With {n}", "Welcome new members and show how to use their services.", "Send the scheduled getting-started guide.", "Get started"],
        retention: ["Your {n} Health Reminders", "Support From {n}", "Share useful service reminders with verified members.", "Continue with support resources and preferences.", "See your reminders"],
        hygiene: ["Keep Your {n} Details Up to Date", "Confirm How {n} Contacts You", "Ask members to confirm contact details and preferences.", "Share preference guidance after a verified update.", "Update your details"],
        reengage: ["Time for a Check-in With {n}?", "Your Next Step With {n}", "Invite consented, inactive members to revisit services.", "Offer next-step information only after renewed click activity.", "Plan your next visit"],
        cart: ["Finish Your {n} Booking", "Need Help With Your Booking?", "Remind people after a tracked booking start without confirmation.", "Offer booking help to people who have not finished.", "Complete your booking"],
        winback: ["We're Here for You at {n}", "See {n} Services Today", "Invite former members with current consent to see current services.", "Send a service guide to eligible former members.", "See our services"],
      },
      guide: ["Read the official service information", "Check eligibility and what is included", "Book or enquire on the official website"],
      legal: "This information is general and does not replace advice from a health professional.",
      strategies: [
        { key: "retention", name: "Care Reminders", goal: "Help members keep up with check-ups and services.", actions: ["Send reminders only to members who opted in to health reminders.", "Link to booking on the official website."] },
        { key: "cart", name: "Booking Completion", goal: "Help people finish bookings they started.", actions: ["Trigger a reminder after a tracked booking start.", "Offer phone help for stalled bookings."] },
        { key: "welcome", name: "New Member Welcome", goal: "Show new members how to use their services.", actions: ["Send a welcome on day 1.", "Follow up with how to book."] },
        { key: "hygiene", name: "Consent and Data Quality", goal: "Keep health communications compliant and delivered.", actions: ["Confirm consent for health topics.", "Remove bounced addresses before sending."] },
      ],
      tips: {
        web: "Make booking and eligibility clear on service pages; keep forms short.",
        audience: "Use only consented, non-sensitive attributes for health audiences.",
        email: "Keep health information general and point to the official website.",
      },
      samples: {
        campaigns: ["{n} health Q&A webinar invitation", "{n} services update", "New member welcome nurture", "{n} monthly newsletter", "New service launch", "Win back former members"],
        events: ["{n} health Q&A webinar", "Community health day", "Year-end health webinar"],
        audiences: ["Members with marketing consent", "Former members", "Booking starters, partial export", "SMS reminder audience"],
        funnel: ["Service page viewed", "Booking started", "Details completed", "Booking confirmed"],
      },
    },
    "health",
  ),
  education: P(
    {
      label: "Education",
      people: "students",
      offering: "courses",
      action: "enrol",
      journeys: {
        engagement: ["Discover Courses at {n}", "Your {n} Course Guide", "Introduce {n} courses to opted-in prospective students.", "Send a course-finder guide to contacts who have not clicked.", "Explore courses"],
        revenue: ["Start Your Application to {n}", "Questions Before You Apply?", "Guide qualified prospective students to apply online.", "Answer common entry and fee questions for those who have not applied.", "Apply now"],
        welcome: ["Welcome to {n}", "Your {n} First-Week Checklist", "Welcome new students with orientation information.", "Send the scheduled first-week checklist.", "Get ready for orientation"],
        retention: ["Support for Your Studies at {n}", "Study Tips From {n}", "Share study support with enrolled students.", "Continue with support services and preferences.", "Find study support"],
        hygiene: ["Keep Your {n} Details Up to Date", "Confirm How {n} Contacts You", "Ask students to confirm contact details and preferences.", "Share preference guidance after a verified update.", "Update your details"],
        reengage: ["Still Thinking About Study?", "Your Next Step With {n}", "Invite consented, inactive prospects to revisit courses.", "Offer a next-step guide only after renewed click activity.", "See courses"],
        cart: ["Finish Your {n} Application", "Need Help With Your Application?", "Remind applicants after a tracked application start without submission.", "Offer application help to people who have not submitted.", "Continue your application"],
        winback: ["Come Back to Study at {n}", "See What's New at {n}", "Invite former students with current consent to see new courses.", "Send a course guide to eligible former students.", "See new courses"],
      },
      guide: ["Find a course on the official website", "Check entry requirements and key dates", "Apply online before the closing date"],
      legal: "Course details, fees and entry requirements may change. Check the official website before applying.",
      strategies: [
        { key: "cart", name: "Application Completion", goal: "Help applicants finish before closing dates.", actions: ["Trigger reminders after a tracked application start.", "Send a closing-date reminder 7 days out."] },
        { key: "engagement", name: "Course Discovery", goal: "Match prospects to courses they browsed.", actions: ["Segment by study area of interest.", "Invite to an open day or webinar."] },
        { key: "welcome", name: "Orientation Onboarding", goal: "Prepare new students for their first week.", actions: ["Send an orientation checklist.", "Follow up with support services."] },
        { key: "retention", name: "Student Success", goal: "Keep enrolled students engaged and supported.", actions: ["Share study support at key moments.", "Ask for preferences mid-term."] },
      ],
      tips: {
        web: "Show entry requirements, fees and key dates near the 'Apply' button.",
        audience: "Use study area of interest and intake date, with consent.",
        email: "Lead with the course and the key date; one clear 'Apply' button.",
      },
      samples: {
        campaigns: ["{n} open day webinar invitation", "{n} course update", "New student welcome nurture", "{n} monthly newsletter", "New course launch", "Re-engage past enquirers"],
        events: ["{n} open day webinar", "Campus tour", "Year-end info session"],
        audiences: ["Prospects with marketing consent", "Past enquirers", "Applicants, partial export", "SMS reminder audience"],
        funnel: ["Course page viewed", "Application started", "Details completed", "Application submitted"],
      },
    },
    "education",
  ),
  travel: P(
    {
      label: "Travel and hospitality",
      people: "travellers",
      offering: "trips and stays",
      action: "book",
      journeys: {
        engagement: ["Plan Your Next Trip With {n}", "Your {n} Travel Inspiration Guide", "Inspire opted-in travellers with {n} destinations and stays.", "Send a short inspiration guide to contacts who have not clicked.", "Explore destinations"],
        revenue: ["Book Your Trip With {n}", "Questions Before You Book?", "Guide opted-in travellers to book online.", "Answer common booking questions for travellers who have not booked.", "Book now"],
        welcome: ["Welcome to {n}", "Get Ready to Travel With {n}", "Welcome new members and show how to plan and manage bookings.", "Send the scheduled trip-planning checklist.", "Start planning"],
        retention: ["Your Upcoming Trip With {n}", "Make the Most of Your Stay", "Help travellers prepare for an upcoming booking.", "Follow up with useful trip information.", "Manage your booking"],
        hygiene: ["Keep Your {n} Details Up to Date", "Confirm How {n} Contacts You", "Ask travellers to confirm contact details and preferences.", "Share preference guidance after a verified update.", "Update your details"],
        reengage: ["Ready for Your Next Getaway?", "Fresh Ideas From {n}", "Invite consented, inactive travellers to see new destinations.", "Offer inspiration only after renewed click activity.", "See new ideas"],
        cart: ["Finish Your {n} Booking", "Your Trip Is Still Waiting", "Remind travellers after a tracked booking start without confirmation.", "Send a second reminder to travellers who have not booked.", "Complete your booking"],
        winback: ["We'd Love to Welcome You Back", "See What's New at {n}", "Invite former travellers with current consent to see new trips.", "Send a guide to eligible former travellers.", "See what's new"],
      },
      guide: ["Choose your dates and destination", "Check inclusions and conditions on the official website", "Book and manage your trip online"],
      legal: "Availability, inclusions and conditions apply. See the official website for booking terms.",
      strategies: [
        { key: "cart", name: "Booking Recovery", goal: "Recover bookings that were started but not finished.", actions: ["Send a reminder within a few hours of a tracked booking start.", "Remind again before dates sell out."] },
        { key: "retention", name: "Pre-Trip Engagement", goal: "Prepare travellers and add useful extras.", actions: ["Send a pre-trip checklist 7 days before travel.", "Include manage-booking links."] },
        { key: "engagement", name: "Destination Inspiration", goal: "Drive visits to destinations travellers browse.", actions: ["Segment by browsed destinations.", "Test seasonal imagery."] },
        { key: "winback", name: "Lapsed Traveller Win-back", goal: "Bring back travellers who have not booked recently.", actions: ["Target travellers with no booking in 12 months and consent.", "Lead with new destinations."] },
      ],
      tips: {
        web: "Show availability, total price and inclusions before the booking form.",
        audience: "Use browsed destinations and travel dates, with consent.",
        email: "Lead with the destination image and one clear booking button.",
      },
      samples: {
        campaigns: ["{n} travel webinar invitation", "{n} destinations update", "New member welcome nurture", "{n} monthly newsletter", "Seasonal destination launch", "Win back lapsed travellers"],
        events: ["{n} travel expo webinar", "Travel roadshow", "Year-end travel webinar"],
        audiences: ["Travellers with marketing consent", "Lapsed travellers", "Booking starters, partial export", "SMS reminder audience"],
        funnel: ["Destination page viewed", "Dates chosen", "Booking started", "Booking confirmed"],
      },
    },
    "travel",
  ),
  energy: P(
    {
      label: "Energy and utilities",
      people: "customers",
      offering: "energy plans",
      action: "switch or join",
      journeys: {
        engagement: ["Energy Made Simple With {n}", "Your {n} Guide to Energy Plans", "Introduce {n} energy plans to opted-in contacts.", "Send a plan guide to contacts who have not clicked.", "Explore energy plans"],
        revenue: ["Join {n} Online", "Questions Before You Switch?", "Guide qualified prospects to compare plans and join online.", "Answer common switching questions for prospects who have not joined.", "Compare plans"],
        welcome: ["Welcome to {n}", "Set Up Your {n} Account", "Welcome new customers and show how to manage their account.", "Send the scheduled account set-up checklist.", "Set up your account"],
        retention: ["Ways to Save Energy With {n}", "Understand Your {n} Bill", "Share energy-saving tips and bill guidance.", "Continue with account and usage information.", "See saving tips"],
        hygiene: ["Keep Your {n} Details Up to Date", "Confirm How {n} Contacts You", "Ask customers to confirm contact details and preferences.", "Share preference guidance after a verified update.", "Update your details"],
        reengage: ["Is Your Plan Still Right for You?", "A Quick Plan Check From {n}", "Invite consented, inactive customers to check their plan.", "Offer a plan check only after renewed click activity.", "Check your plan"],
        cart: ["Finish Joining {n}", "Need Help Finishing?", "Remind people after a tracked sign-up start without completion.", "Offer help to people who have not finished.", "Continue joining"],
        winback: ["Come Back to {n}", "See Today's {n} Plans", "Invite former customers with current consent to see current plans.", "Send a plan guide to eligible former customers.", "See current plans"],
      },
      guide: ["Compare plans on the official website", "Check the energy fact sheet for your area", "Join online in a few minutes"],
      legal: "Rates and plan details vary by area. See the energy fact sheet on the official website.",
      strategies: [
        { key: "cart", name: "Sign-up Completion", goal: "Help people finish joining.", actions: ["Trigger a reminder after a tracked sign-up start.", "Offer phone help for stalled sign-ups."] },
        { key: "retention", name: "Bill Shock Prevention", goal: "Reduce complaints and churn after high bills.", actions: ["Send usage tips before peak seasons.", "Explain bills in plain language."] },
        { key: "welcome", name: "New Customer Onboarding", goal: "Get new customers set up online.", actions: ["Send account set-up steps on day 1.", "Follow up with paperless billing."] },
        { key: "hygiene", name: "Contact Data Quality", goal: "Keep billing and outage messages delivered.", actions: ["Confirm contact details yearly.", "Remove bounced addresses."] },
      ],
      tips: {
        web: "Show plan comparison and the energy fact sheet near the 'Join' button.",
        audience: "Use plan type and region, with consent; exclude customers in hardship programs from sales messages.",
        email: "Link to the energy fact sheet and keep rates on the website.",
      },
      samples: {
        campaigns: ["{n} energy webinar invitation", "{n} plan update", "New customer welcome nurture", "{n} monthly newsletter", "New plan launch", "Win back former customers"],
        events: ["{n} energy-saving webinar", "Community event", "Year-end energy webinar"],
        audiences: ["Customers with marketing consent", "Former customers", "Sign-up starters, partial export", "SMS reminder audience"],
        funnel: ["Plan page viewed", "Plan chosen", "Sign-up started", "Sign-up completed"],
      },
    },
    "energy",
  ),
  software: P(
    {
      label: "Software and business services",
      people: "customers",
      offering: "solutions",
      action: "book a demo",
      journeys: {
        engagement: ["See What {n} Can Do for Your Team", "Your {n} Guide to Getting Value Fast", "Introduce {n} solutions to opted-in business contacts.", "Send a short use-case guide to contacts who have not clicked.", "See how it works"],
        revenue: ["Book a {n} Demo", "Questions Before Your Demo?", "Invite qualified, opted-in leads to book a demo.", "Answer common evaluation questions for leads who have not booked.", "Book a demo"],
        welcome: ["Welcome to {n}", "Your {n} Getting-Started Checklist", "Welcome new customers and help them get set up.", "Send the scheduled onboarding checklist.", "Get started"],
        retention: ["Get More From {n}", "New {n} Features for Your Team", "Share features and best practices with active customers.", "Continue with training resources.", "Explore features"],
        hygiene: ["Keep Your {n} Details Up to Date", "Choose the {n} Updates You Want", "Ask contacts to confirm their role and preferences.", "Share preference guidance after a verified update.", "Update preferences"],
        reengage: ["Still Evaluating {n}?", "A Quick Update From {n}", "Invite consented, inactive leads to see what is new.", "Offer a next-step guide only after renewed click activity.", "See what's new"],
        cart: ["Finish Setting Up {n}", "Need Help Getting Started?", "Remind trial users after a tracked set-up start without completion.", "Offer onboarding help to users who have not finished.", "Continue set-up"],
        winback: ["See What's New at {n}", "Let's Reconnect", "Invite former customers with current consent to see new capabilities.", "Send a guide to eligible former customers.", "See what's new"],
      },
      guide: ["Read the product overview on the official website", "See customer stories and use cases", "Book a demo with the team"],
      legal: "",
      strategies: [
        { key: "revenue", name: "Lead-to-Demo Nurture", goal: "Move qualified leads to a demo.", actions: ["Score leads by engagement and fit.", "Send a demo invitation after two content clicks."] },
        { key: "welcome", name: "Customer Onboarding", goal: "Get new customers to first value quickly.", actions: ["Send a set-up checklist on day 1.", "Follow up when key set-up steps are missing."] },
        { key: "engagement", name: "Thought Leadership Webinars", goal: "Grow engaged leads through events.", actions: ["Invite by role and industry.", "Follow up attendees and no-shows differently."] },
        { key: "retention", name: "Feature Adoption", goal: "Increase usage and renewals.", actions: ["Target accounts with low feature usage.", "Share short how-to content."] },
      ],
      tips: {
        web: "Put the 'Book a demo' button and customer proof on solution pages; keep forms short.",
        audience: "Use role, company size and engagement score, with consent.",
        email: "Lead with one business outcome and one clear demo or resource link.",
      },
      samples: {
        campaigns: ["{n} product webinar invitation", "{n} product update", "New customer onboarding nurture", "{n} monthly newsletter", "New solution launch", "Re-engage stalled leads"],
        events: ["{n} product webinar", "Customer roadshow", "Year-end planning webinar"],
        audiences: ["Contacts with marketing consent", "Stalled leads", "Trial users, partial export", "SMS event reminder audience"],
        funnel: ["Solution page viewed", "Demo form started", "Details completed", "Demo booked"],
      },
    },
    "software",
  ),
  general: P(
    {
      label: "General business",
      people: "customers",
      offering: "products and services",
      action: "take the next step",
      journeys: {
        engagement: ["Discover What {n} Offers", "Your {n} Guide for the Next Step", "Introduce the {n} offering from its official website with one clear action.", "Offer a shorter guide to contacts who have not clicked.", "Explore your options"],
        revenue: ["Explore Your Options With {n}", "Help Choosing Your Next Step With {n}", "Guide qualified, opted-in prospects toward the official {n} offering.", "Answer common selection questions for prospects who have not converted.", "Explore your options"],
        welcome: ["Welcome to {n}", "Your {n} Getting-Started Checklist", "Help verified new {n} customers get started.", "Send the scheduled getting-started checklist after the welcome email.", "Get started"],
        retention: ["Useful {n} Resources for You", "{n} Support and Communication Preferences", "Share {n} resources with verified customers who have requested support.", "Continue the support sequence with guidance and preference choices.", "See resources"],
        hygiene: ["Choose the {n} Updates You Want", "Confirm Your {n} Communication Choices", "Ask opted-in, deliverable contacts to review their preferences.", "Share preference guidance only with contacts whose preference update is verified.", "Review preferences"],
        reengage: ["Rediscover {n}", "Would You Like to Stay in Touch With {n}?", "Invite consented inactive contacts to revisit the official {n} offering.", "Offer a next-step guide only after renewed click activity.", "See what's new"],
        cart: ["Continue Where You Left Off at {n}", "Help Completing Your Next Step With {n}", "Follow up after a verified incomplete checkout or application event.", "Offer help to contacts who have not completed the tracked action.", "Continue"],
        winback: ["See What Is New at {n}", "A Guide to Returning to {n}", "Invite verified former {n} customers with current consent to revisit the offering.", "Offer a useful guide to eligible contacts who have not converted.", "See what's new"],
      },
      guide: ["Review the official information", "Choose the option that is relevant to you", "Use the official website for your next step"],
      legal: "",
      strategies: [
        { key: "engagement", name: "Offering Discovery", goal: "Drive visits to the main pages of the website.", actions: ["Test one clear call to action per email.", "Measure clicks before expanding the audience."] },
        { key: "welcome", name: "New Customer Welcome", goal: "Help new customers get started.", actions: ["Send a welcome on day 1.", "Follow up with a getting-started checklist."] },
        { key: "reengage", name: "Inactive Re-engagement", goal: "Bring back inactive, consented contacts.", actions: ["Target contacts with no click in 90 days.", "Offer a preference choice."] },
        { key: "hygiene", name: "List Health", goal: "Protect delivery and trust.", actions: ["Remove bounced and unsubscribed contacts.", "Ask for preferences yearly."] },
      ],
      tips: {
        web: "Make the next action on each main page obvious and reduce competing links.",
        audience: "Use consented contacts and the pages they visited.",
        email: "Keep one clear call to action that points to a specific official page.",
      },
      samples: {
        campaigns: ["{n} customer webinar invitation", "{n} product and service update", "New customer welcome nurture", "{n} monthly newsletter", "New offering launch", "Win back lapsed customers"],
        events: ["{n} customer webinar", "Customer roadshow", "Year-end customer webinar"],
        audiences: ["{n} newsletter subscribers", "Lapsed customers to re-engage", "Customer contacts, partial export", "{n} SMS reminder audience"],
        funnel: ["Product or service page viewed", "Product or plan chosen", "Checkout or application started", "Purchase or sign-up confirmed"],
      },
    },
    "general",
  ),
};

const SIGNALS: [IndustryKey, RegExp][] = [
  ["insurance", /\b(insurance|insurer|insure[ds]?|policy|policies|policyholders?|claims?|premiums?|excess|cover(age)?)\b/gi],
  ["banking", /\b(bank(ing)?|loans?|mortgages?|home loans?|credit cards?|savings?|superannuation|super fund|deposits?|interest rates?|investing|investments?)\b/gi],
  ["telco", /\b(mobile plans?|broadband|nbn|internet plans?|sim|5g|4g|prepaid|postpaid|data plans?|network coverage)\b/gi],
  ["energy", /\b(electricity|energy plans?|gas|solar|renewable energy|power bills?|kwh|energy)\b/gi],
  ["health", /\b(health|hospitals?|clinics?|doctors?|patients?|medical|pharmacy|dental|dentists?|physio\w*|appointments?)\b/gi],
  ["education", /\b(universit(y|ies)|courses?|students?|enrol(l?ment)?s?|degrees?|campus|tafe|school|study|learning)\b/gi],
  ["travel", /\b(travel|flights?|hotels?|holidays?|destinations?|cruises?|tours?|resorts?|stays?|bookings?)\b/gi],
  ["software", /\b(software|saas|platform|cloud|api|solutions?|demo|enterprise|crm|analytics|automation)\b/gi],
  ["retail", /\b(shop(ping)?|stores?|buy|cart|checkout|sale|clothing|fashion|groceries|delivery|click and collect|products?)\b/gi],
];

/** The industry the website text describes most (general when nothing stands out). */
export function detectIndustry(text: string): IndustryKey {
  const t = (text || "").slice(0, 20000);
  let best: IndustryKey = "general",
    score = 0;
  for (const [key, re] of SIGNALS) {
    const n = (t.match(re) || []).length;
    if (n > score) {
      best = key;
      score = n;
    }
  }
  return score >= 2 ? best : "general";
}

export function industryProfile(key: string | undefined): IndustryProfile {
  return INDUSTRIES[(key as IndustryKey) || "general"] || INDUSTRIES.general;
}

/** Fills {n} with the account name. */
export function named(text: string, name: string) {
  return text.split("{n}").join(name);
}

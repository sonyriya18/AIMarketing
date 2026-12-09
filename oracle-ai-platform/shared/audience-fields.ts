// Plain-language meaning of the Unity profile fields the Audience Builder offers, so a user knows
// what to put in each condition. Fields not listed here are shown by name only.
export const FIELD_HELP: Record<string, string> = {
  email: "The person's email address. Use \"is present\" to keep people you can email.",
  phone: "The person's mobile number. Use \"is present\" for SMS audiences.",
  country: "Country code, e.g. AU, NZ, BR.",
  state: "State or region code, e.g. NSW, VIC, SP, RJ.",
  city: "City, e.g. Sydney, São Paulo.",
  emailConsent: "Email marketing consent: granted or denied. Use granted for any email audience.",
  smsConsent: "SMS marketing consent: granted or denied. Use granted for any SMS audience.",
  customerStatus: "Where the person is today: customer/member, prospect, or lapsed/former.",
  customerSince: "Date the person became a customer or member (plan start).",
  lastPurchaseAt: "Date of the last order or purchase. Empty = never bought.",
  lastVisitAt: "Date of the last website visit.",
  lastPageType: "Type of website page viewed last: news, brand, plan, product, offer or page.",
  lastOfferClickAt: "Date the person last clicked an offer or sale email.",
  ageVerified: "yes when the person is verified as 18 or over (needed for alcohol marketing).",
  sourceSystem: "Which system the record came from: crm, web, store or app.",
  masterId: "Unity master ID: one person joined across systems.",
  updatedAt: "Date the record was last updated.",
  firstName: "First name, for personalisation.",
};

/** One-line explanation of each operator, shown next to the condition list. */
export const OPERATOR_HELP: Record<string, string> = {
  equals: "exactly this value",
  not_equals: "anything except this value",
  contains: "has this text anywhere",
  starts_with: "begins with this text",
  is_present: "has any value",
  is_missing: "is empty",
  gt: "more than (numbers)",
  gte: "at least (numbers)",
  lt: "less than (numbers)",
  lte: "at most (numbers)",
  before: "earlier than this date (YYYY-MM-DD)",
  after: "later than this date (YYYY-MM-DD)",
  in: "one of a list: a, b, c",
};

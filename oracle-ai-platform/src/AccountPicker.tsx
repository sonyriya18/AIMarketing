// "Choose your account": shown after sign-in (and from "Switch account" in the header). The person
// picks the client business they will work on; its own applications then open for that client.
// Each account shows its applications as badges. The first time an account is set up (from a client
// template or as "Other account"), the person ticks which applications it uses; providers can change
// them later in "Client companies and subscriptions".
import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, Building2, Check, Globe, Plus } from "lucide-react";
import { api } from "./api";
import { Button, ErrorBox, Field } from "./ui";
import {
  PRODUCT_IDS,
  product,
  ROLE_LABEL,
  type ProductId,
  type Session,
} from "../shared/catalog";
import { CLIENT_TEMPLATES, SECTOR_LABEL, type Brand } from "../shared/clients";
import { INDUSTRIES, type IndustryKey } from "../shared/industry";

const CHOSEN_KEY = "oap.accountChosen";
/** Remembers, for this browser tab only, that an account was chosen after signing in. */
export const accountChoice = {
  done: () => {
    try {
      return !!sessionStorage.getItem(CHOSEN_KEY);
    } catch {
      return true;
    }
  },
  set: (id: string) => {
    try {
      sessionStorage.setItem(CHOSEN_KEY, id);
    } catch {
      /* storage unavailable: the picker simply shows again next time */
    }
  },
  clear: () => {
    try {
      sessionStorage.removeItem(CHOSEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

const host = (url?: string) => {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, "") : "";
  } catch {
    return "";
  }
};
const slugOf = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50) || "client";

type Company = {
  id: string;
  name: string;
  slug: string;
  brand?: Brand;
  member: boolean;
  tools?: { app: ProductId; enabled: boolean }[];
};

/** Short application names as badges (each app keeps its own colour). */
export function AppBadges({ apps }: { apps: ProductId[] }) {
  if (!apps.length) return null;
  return (
    <span className="app-badges" aria-label="Applications">
      {PRODUCT_IDS.filter((a) => apps.includes(a)).map((a) => (
        <span key={a} className={"app-badge app-" + a}>
          {product(a).short}
        </span>
      ))}
    </span>
  );
}

/** First-time choice: which applications this account uses (at least one). */
export type Dates = { from: string; until: string };
export type AppDates = Partial<Record<ProductId, Dates>>;
const NO_DATES: Dates = { from: "", until: "" };

/** Optional subscription dates of one application (YYYY-MM-DD, UTC); empty = open. */
export function datesProblem(d: Dates, today = new Date().toISOString().slice(0, 10)) {
  if (d.from && d.until && d.until <= d.from)
    return "the end date must be after the start date";
  if (d.until && d.until <= today)
    return "the end date must be in the future, or the application would never open";
  return null;
}

/**
 * First-time choice: which applications this account uses (at least one), each with its own
 * optional From / Until dates, like the provider console's subscriptions.
 */
function AppChoice({
  name,
  value,
  onChange,
  dates,
  onDates,
}: {
  name: string;
  value: ProductId[];
  onChange: (apps: ProductId[]) => void;
  dates: AppDates;
  onDates: (d: AppDates) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const later = value.filter((a) => (dates[a]?.from || "") > today);
  return (
    <div className="app-choice">
      <h2>Which applications does {name} use?</h2>
      <p className="muted">
        First time only. Tick at least one; only these open for the account.
        Each application has its own subscription dates.
      </p>
      <fieldset className="app-choice-grid">
        <legend className="sr-only">Applications</legend>
        {PRODUCT_IDS.map((app) => {
          const on = value.includes(app);
          const d = dates[app] || NO_DATES;
          const short = product(app).short;
          return (
            <div key={app} className={"app-option app-" + app + (on ? " on" : "")}>
              <label className="app-option-main">
                <input
                  type="checkbox"
                  aria-label={product(app).name}
                  checked={on}
                  onChange={(e) =>
                    onChange(
                      e.target.checked
                        ? [...value, app]
                        : value.filter((a) => a !== app),
                    )
                  }
                />
                <span className="app-option-box" aria-hidden="true">
                  {on && <Check size={13} />}
                </span>
                <span>
                  <strong>{product(app).name}</strong>
                  <small>{product(app).description}</small>
                </span>
              </label>
              {on && (
                <div className="app-option-dates">
                  <label>
                    From
                    <input
                      type="date"
                      aria-label={`${short} start date`}
                      value={d.from}
                      onChange={(e) =>
                        onDates({ ...dates, [app]: { ...d, from: e.target.value } })
                      }
                    />
                  </label>
                  <label>
                    Until
                    <input
                      type="date"
                      aria-label={`${short} end date`}
                      value={d.until}
                      min={d.from || undefined}
                      onChange={(e) =>
                        onDates({ ...dates, [app]: { ...d, until: e.target.value } })
                      }
                    />
                  </label>
                </div>
              )}
            </div>
          );
        })}
      </fieldset>
      <p className="muted small">
        Leave dates empty for an open-ended subscription (starts now, no end).
        Dates are in UTC. Platform administrators can change them later in
        Client companies and subscriptions.
        {later.length > 0 &&
          ` ${later.map((a) => product(a).short).join(", ")} will open on ${later.map((a) => dates[a]!.from).join(", ")}.`}
      </p>
    </div>
  );
}

export function AccountPicker({
  session,
  onOpen,
  onCancel,
}: {
  session: Session;
  onOpen: (workspaceId: string) => Promise<void>;
  onCancel?: () => void;
}) {
  const [selected, setSelected] = useState<string>(
    session.workspace?.id || session.workspaces[0]?.id || "",
  );
  const [companies, setCompanies] = useState<Company[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [form, setForm] = useState({
    name: "",
    website: "",
    industry: "",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    currency: "USD",
  });
  // The applications ticked for a new account (template or "Other account").
  const [apps, setApps] = useState<ProductId[]>([]);
  const [dates, setDates] = useState<AppDates>({});
  useEffect(() => {
    if (session.provider)
      api<{ companies: Company[] }>("/provider/companies")
        .then((r) => setCompanies(r.companies))
        .catch(() => setCompanies([]));
  }, [session.provider]);

  // Client templates not yet in the person's own list: set up (or join) with one click.
  const templates = useMemo(
    () =>
      session.provider
        ? CLIENT_TEMPLATES.filter(
            (t) =>
              !session.workspaces.some(
                (w) => w.brand?.template === t.key || w.slug === t.slug,
              ),
          )
        : [],
    [session],
  );
  const workspace = session.workspaces.find((w) => w.id === selected);
  const template = templates.find((t) => "template:" + t.key === selected);
  // A client that exists already (joined as administrator) keeps its applications.
  const existing = template
    ? companies.find(
        (c) => c.brand?.template === template.key || c.slug === template.slug,
      )
    : undefined;
  const choosing = (!!template && !existing) || selected === "other";
  const preview: { name: string; brand?: Brand; apps?: ProductId[] } | null =
    workspace
      ? { name: workspace.name, brand: workspace.brand, apps: workspace.apps }
      : template
        ? {
            name: template.name,
            brand: template.brand,
            apps: existing?.tools?.filter((t) => t.enabled).map((t) => t.app),
          }
        : null;

  const create = async (body: Record<string, unknown>, slug: string) => {
    // A taken address gets a short suffix; everything else is reported as is.
    for (let i = 0; i < 5; i++)
      try {
        return (
          await api<{ id: string }>("/provider/companies", {
            ...body,
            slug: i ? `${slug}-${i + 1}` : slug,
          })
        ).id;
      } catch (e) {
        if (!/already in use/.test((e as Error).message) || i === 4) throw e;
      }
    throw Error("Could not create the account");
  };
  const allTools = (apps: ProductId[]) =>
    PRODUCT_IDS.map((app) =>
      apps.includes(app)
        ? {
            app,
            enabled: true,
            startsAt: dates[app]?.from || null,
            endsAt: dates[app]?.until || null,
          }
        : { app, enabled: false },
    );

  const proceed = async () => {
    setBusy(true);
    setError(null);
    try {
      let id = workspace?.id;
      if (choosing && !apps.length)
        throw Error("Choose at least one application");
      if (choosing)
        for (const app of apps) {
          const problem = datesProblem(dates[app] || NO_DATES);
          if (problem) throw Error(`${product(app).short}: ${problem}`);
        }
      if (template) {
        if (existing) {
          // The client exists already: join it as an administrator.
          await api(`/provider/companies/${existing.id}/admins`, {
            email: session.user.email,
          });
          id = existing.id;
        } else
          id = await create(
            {
              name: template.name,
              adminEmail: session.user.email,
              tools: allTools(apps),
              template: template.key,
            },
            template.slug,
          );
      } else if (selected === "other") {
        const name = form.name.trim();
        if (!name) throw Error("Enter the account name");
        const website = form.website.trim();
        if (website && !/^https:\/\//i.test(website))
          throw Error("Enter the official website as a full https:// address");
        id = await create(
          {
            name,
            adminEmail: session.user.email,
            tools: allTools(apps),
            brand: {
              displayName: name,
              sector: "general",
              ...(form.industry ? { industry: form.industry } : {}),
              timezone: form.timezone.trim() || "UTC",
              currency: form.currency.trim().toUpperCase() || "USD",
              responsysAccount: name,
              ...(website
                ? {
                    website,
                    responsysWebsite: website,
                    links: [{ label: `${name} website`, url: website }],
                  }
                : {}),
            },
          },
          slugOf(name),
        );
      }
      if (!id) throw Error("Select an account");
      accountChoice.set(id);
      await onOpen(id);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  const logo = preview?.brand?.logos?.primary;
  return (
    <main className="account-picker">
      <section className="account-card">
        <h1>Choose your account</h1>
        <p className="muted">
          Select the business to load its applications, uploads, reports and
          recommendations.
        </p>
        <Field label="Account">
          <select
            aria-label="Account"
            value={selected}
            onChange={(e) => {
              setSelected(e.target.value);
              setApps([]);
              setDates({});
              setError(null);
            }}
          >
            <option value="" disabled>
              Select an account
            </option>
            {session.workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.brand?.displayName || w.name}
              </option>
            ))}
            {templates.map((t) => (
              <option key={t.key} value={"template:" + t.key}>
                {t.brand.displayName || t.name}
              </option>
            ))}
            {session.provider && <option value="other">Other account</option>}
          </select>
        </Field>

        {preview && (
          <div
            className="account-preview"
            style={{ borderLeftColor: preview.brand?.color || undefined }}
          >
            {logo ? (
              <img
                src={logo}
                alt={`${preview.brand?.displayName || preview.name} logo`}
              />
            ) : (
              <span className="account-initial">
                <Building2 size={22} />
              </span>
            )}
            <div>
              <strong>{preview.brand?.displayName || preview.name}</strong>
              <div className="chips">
                {preview.brand?.sector && (
                  <span className="chip">
                    {preview.brand.sector === "general" && preview.brand.industry
                      ? INDUSTRIES[preview.brand.industry].label
                      : SECTOR_LABEL[preview.brand.sector]}
                  </span>
                )}
                {preview.brand?.website && (
                  <a
                    className="chip link-chip"
                    href={preview.brand.website}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Globe size={12} /> {host(preview.brand.website)}
                  </a>
                )}
                {preview.brand?.timezone && (
                  <span className="chip">{preview.brand.timezone}</span>
                )}
                {preview.brand?.currency && (
                  <span className="chip">{preview.brand.currency}</span>
                )}
                {workspace && (
                  <span className="chip">{ROLE_LABEL[workspace.role]}</span>
                )}
              </div>
              {preview.apps?.length ? (
                <AppBadges apps={preview.apps} />
              ) : template && !existing ? (
                <span className="muted small">New account: choose its applications below</span>
              ) : null}
            </div>
          </div>
        )}

        {selected === "other" && (
          <div className="account-other">
            <h2>
              <Plus size={16} /> Add an account
            </h2>
            <Field label="Account name">
              <input
                value={form.name}
                maxLength={120}
                placeholder="e.g. your client's company name"
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
            <Field
              label="Official business website"
              hint="We read this website for the logo, brand colour, main pages and business facts, and every application uses them for its content (takes a few seconds)."
            >
              <input
                type="url"
                value={form.website}
                placeholder="https://www.example.com/"
                onChange={(e) => setForm({ ...form, website: e.target.value })}
              />
            </Field>
            <Field
              label="Industry"
              hint="Chooses the journeys, wording and recommendations. Leave it on automatic to read it from the website."
            >
              <select
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
              >
                <option value="">Automatic (from the website)</option>
                {(Object.keys(INDUSTRIES) as IndustryKey[]).map((k) => (
                  <option key={k} value={k}>
                    {INDUSTRIES[k].label}
                  </option>
                ))}
              </select>
            </Field>
            <div className="form-row">
              <Field
                label="Account timezone (IANA)"
                hint="e.g. Australia/Sydney or America/Sao_Paulo"
              >
                <input
                  value={form.timezone}
                  onChange={(e) =>
                    setForm({ ...form, timezone: e.target.value })
                  }
                />
              </Field>
              <Field label="Currency" hint="Three letters, e.g. AUD">
                <input
                  value={form.currency}
                  maxLength={3}
                  onChange={(e) =>
                    setForm({ ...form, currency: e.target.value })
                  }
                />
              </Field>
            </div>
          </div>
        )}

        {choosing && (
          <AppChoice
            name={
              selected === "other"
                ? form.name.trim() || "this account"
                : template!.brand.displayName || template!.name
            }
            value={apps}
            onChange={(v) => {
              setApps(v);
              setError(null);
            }}
            dates={dates}
            onDates={(d) => {
              setDates(d);
              setError(null);
            }}
          />
        )}

        <ErrorBox error={error} />
        <div className="button-row">
          <Button primary busy={busy} disabled={!selected} onClick={proceed}>
            {choosing ? "Save and continue" : "Continue to applications"}{" "}
            <ArrowRight size={16} />
          </Button>
          {onCancel && <Button onClick={onCancel}>Cancel</Button>}
        </div>
      </section>
    </main>
  );
}

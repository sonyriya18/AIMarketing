// "Choose your account": shown after sign-in (and from "Switch account" in the header). The person
// picks the client business they will work on; every application then opens for that client.
// Platform providers can also set up a client from a template (Amil Dental, Endeavour Group) or
// add another business with its official website, timezone and currency.
import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, Building2, Globe, Plus } from "lucide-react";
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
};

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
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    currency: "USD",
    apps: [...PRODUCT_IDS] as ProductId[],
  });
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
  const preview: { name: string; brand?: Brand } | null = workspace
    ? { name: workspace.name, brand: workspace.brand }
    : template
      ? { name: template.name, brand: template.brand }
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
    PRODUCT_IDS.map((app) => ({ app, enabled: apps.includes(app) }));

  const proceed = async () => {
    setBusy(true);
    setError(null);
    try {
      let id = workspace?.id;
      if (template) {
        const existing = companies.find(
          (c) => c.brand?.template === template.key || c.slug === template.slug,
        );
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
              tools: allTools([...PRODUCT_IDS]),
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
        if (!form.apps.length) throw Error("Choose at least one application");
        id = await create(
          {
            name,
            adminEmail: session.user.email,
            tools: allTools(form.apps),
            brand: {
              displayName: name,
              sector: "general",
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
                {t.brand.displayName || t.name} (set up)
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
                    {SECTOR_LABEL[preview.brand.sector]}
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
              {template && (
                <small className="muted">
                  Sets up this client with all four applications and opens it.
                  You are its administrator.
                </small>
              )}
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
                placeholder="e.g. Suncorp"
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
            <Field
              label="Official business website"
              hint="Used with your report data to tailor AI recommendations and content to the business."
            >
              <input
                type="url"
                value={form.website}
                placeholder="https://www.example.com/"
                onChange={(e) => setForm({ ...form, website: e.target.value })}
              />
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
            <fieldset className="account-apps">
              <legend>Applications</legend>
              {PRODUCT_IDS.map((app) => (
                <label key={app} className="checkbox">
                  <input
                    type="checkbox"
                    checked={form.apps.includes(app)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        apps: e.target.checked
                          ? [...form.apps, app]
                          : form.apps.filter((a) => a !== app),
                      })
                    }
                  />
                  {product(app).name}
                </label>
              ))}
            </fieldset>
          </div>
        )}

        <ErrorBox error={error} />
        <div className="button-row">
          <Button primary busy={busy} disabled={!selected} onClick={proceed}>
            Continue to applications <ArrowRight size={16} />
          </Button>
          {onCancel && <Button onClick={onCancel}>Cancel</Button>}
        </div>
      </section>
    </main>
  );
}

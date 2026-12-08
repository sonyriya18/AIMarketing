// Validation for client branding. Only HTTPS links and bundled, HTTPS or data-image logos are
// accepted; text is length-limited. Branding is display context and never grants access.
import { z } from "zod";
import { BUNDLED_LOGOS, CLIENT_TEMPLATES, type Brand } from "../shared/clients";
import { HttpError } from "./security";
import { industryProfile } from "../shared/industry";

const httpsUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" && !u.username && !u.password;
    } catch {
      return false;
    }
  }, "Use a full https:// address");
const optionalUrl = z
  .union([httpsUrl, z.literal("").transform(() => undefined)])
  .optional();
const logo = z
  .string()
  .max(300000)
  .refine(
    (v) =>
      (BUNDLED_LOGOS as readonly string[]).includes(v) ||
      /^https:\/\//.test(v) ||
      /^data:image\/(png|jpeg|webp|gif);base64,/.test(v) ||
      safeSvgData(v),
    "Use a bundled logo, an HTTPS logo or a PNG/JPEG/WebP/GIF data image (or a plain SVG)",
  );

/** An SVG logo read from a website: a real SVG with nothing active in it (no scripts or links). */
export function safeSvgData(v: string) {
  const m = v.match(/^data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return false;
  const svg = Buffer.from(m[1]!, "base64").toString("utf8");
  return (
    /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(svg) &&
    !/<script|<foreignObject|<iframe|\son[a-z]+\s*=|javascript:|(?:xlink:)?href\s*=\s*["'](?!#)/i.test(svg)
  );
}
const optionalLogo = z
  .union([logo, z.literal("").transform(() => undefined)])
  .optional();

export const brandSchema = z
  .object({
    template: z.string().max(60).optional(),
    displayName: z.string().trim().max(160).optional(),
    summary: z.string().trim().max(600).optional(),
    sector: z.enum(["liquor_retail", "dental_health", "general"]).optional(),
    accent: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #00adff")
      .optional(),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #1c4220")
      .optional(),
    logos: z
      .object({
        primary: optionalLogo,
        secondary: optionalLogo,
        onDark: optionalLogo,
      })
      .optional(),
    logoSource: optionalUrl,
    industry: z
      .enum(["insurance", "banking", "retail", "telco", "health", "education", "travel", "energy", "software", "general"])
      .optional(),
    website: optionalUrl,
    links: z
      .array(
        z.object({ label: z.string().trim().min(1).max(80), url: httpsUrl }),
      )
      .max(10)
      .optional(),
    appLinks: z
      .object({
        responsys: optionalUrl,
        eloqua: optionalUrl,
        unity: optionalUrl,
        infinity: optionalUrl,
      })
      .optional(),
    facts: z
      .array(
        z.object({
          id: z.string().regex(/^W\d{1,2}$/),
          text: z.string().trim().min(1).max(400),
          source: httpsUrl,
        }),
      )
      .max(20)
      .optional(),
    guardrails: z.array(z.string().trim().min(1).max(300)).max(10).optional(),
    researchedOn: z.iso.date().optional(),
    timezone: z.string().max(60).optional(),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .optional(),
    responsysAccount: z.string().trim().max(120).optional(),
    responsysWebsite: optionalUrl,
  })
  .strict();

export function parseBrand(input: unknown): Brand {
  const r = brandSchema.safeParse(input ?? {});
  if (!r.success)
    throw new HttpError(
      422,
      "Branding: " +
        r.error.issues
          .map((i) => `${i.path.join(".") || "brand"}: ${i.message}`)
          .join("; "),
    );
  return r.data as Brand;
}

export function templateBrand(key: string | undefined): Brand | null {
  if (!key) return null;
  const t = CLIENT_TEMPLATES.find((x) => x.key === key);
  if (!t) throw new HttpError(422, "Unknown client template");
  return structuredClone(t.brand);
}

/**
 * The client's business profile and marketing rules as citable AI documents. They are context
 * from official websites and the administrator, never measured results.
 */
export function clientDocuments(
  name: string | undefined,
  brand: Brand | null | undefined,
): { id: string; title: string; content: string }[] {
  if (!brand || !Object.keys(brand).length) return [];
  const docs: { id: string; title: string; content: string }[] = [];
  const facts = (brand.facts || []).map(
    (f) => `${f.id}: ${f.text} (source: ${f.source})`,
  );
  if (brand.summary || facts.length)
    docs.push({
      id: "client-profile",
      title: `${brand.displayName || name || "Client"}: business profile from official websites${brand.researchedOn ? ` (read ${brand.researchedOn})` : ""}`,
      content: [
        brand.summary || "",
        brand.sector ? `Sector: ${brand.sector.replace("_", " ")}.` : "",
        // Other accounts: the industry read from the website, and the advice that fits it.
        !brand.template && brand.industry
          ? `Industry (from the official website): ${industryProfile(brand.industry).label}. Recommend for ${industryProfile(brand.industry).people}: ${industryProfile(brand.industry).tips.audience} ${industryProfile(brand.industry).tips.email} ${industryProfile(brand.industry).tips.web}`
          : "",
        brand.timezone ? `Timezone: ${brand.timezone}.` : "",
        brand.currency ? `Currency: ${brand.currency}.` : "",
        ...facts,
        "This is business context, not campaign results.",
      ]
        .filter(Boolean)
        .join("\n"),
    });
  // Other accounts get the industry's legal line as a marketing rule (no guardrails of their own).
  const rules = [
    ...(brand.guardrails || []),
    ...(!brand.template && brand.industry && industryProfile(brand.industry).legal
      ? [`Include in emails: ${industryProfile(brand.industry).legal}`]
      : []),
  ];
  if (rules.length)
    docs.push({
      id: "client-rules",
      title: `${brand.displayName || name || "Client"}: marketing rules`,
      content:
        rules.map((g) => `- ${g}`).join("\n") +
        "\nEvery recommendation, audience and draft must follow these rules.",
    });
  return docs;
}

/**
 * Companies created from the earlier "Endeavour Group – Dan Murphy's" template move to the current
 * Endeavour Group template (Endeavour logo only). The client's own Oracle login addresses are kept.
 * Runs at start; changes only branding that still carries that template marker.
 */
export async function upgradeClientTemplates(db: {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }>;
}) {
  const current = templateBrand("endeavour-group")!;
  const { rows } = await db.query(
    "SELECT id,brand FROM workspaces WHERE brand->>'template'='endeavour-danmurphys'",
  );
  for (const r of rows)
    await db.query("UPDATE workspaces SET brand=$2 WHERE id=$1", [
      r.id,
      JSON.stringify({ ...current, appLinks: r.brand?.appLinks || {} }),
    ]);
  // Endeavour Group companies point at the Endeavour Group Responsys account and website
  // (earlier versions used the "Endeavour Group - DM" account with Dan Murphy's content).
  const eg = await db.query(
    "SELECT id,brand FROM workspaces WHERE brand->>'template'='endeavour-group' AND brand->>'responsysAccount'='Endeavour Group - DM'",
  );
  for (const r of eg.rows)
    await db.query("UPDATE workspaces SET brand=$2 WHERE id=$1", [
      r.id,
      JSON.stringify({
        ...r.brand,
        responsysAccount: current.responsysAccount,
        responsysWebsite: current.responsysWebsite,
      }),
    ]);
  return rows.length + eg.rows.length;
}

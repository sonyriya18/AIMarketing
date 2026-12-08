// Studio screens, modelled on the Responsys screens: entity deep dive against the account
// pattern, head-to-head and portfolio comparison, flow diagrams, the Eloqua email builder and
// campaign preview, the Unity audience builder and customer profile. All numbers come from the
// server (/sources/:id/studio); this file only arranges and draws them.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useClientBrand, useLogoData, sectorLegal } from "./Brand";
import { ActivationPanel, JourneyWhatIf, NurtureBuilder } from "./Advanced";
import type { Brand } from "../shared/clients";
import { industryProfile, named } from "../shared/industry";
import {
  clientLinks,
  emailThemes,
  linkUrl,
  type ClientLink,
  type EmailTheme,
} from "../shared/email-kit";
import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  Monitor,
  Smartphone,
  Search,
  Sparkles,
  Save,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { api } from "./api";
import { Button, Empty, ErrorBox, Field, Panel } from "./ui";
import { ChartView, SERIES, fmtValue } from "./Charts";
import type {
  Flow,
  Report,
  Source,
  Studio,
  StudioEntity,
  StudioMetric,
} from "../shared/catalog";

/* ------------------------------- data ------------------------------- */

export function useStudio(
  source: Source,
  report: Report | null,
  periodStart?: string,
  periodEnd?: string,
) {
  const [studio, setStudio] = useState<Studio | null>(null),
    [error, setError] = useState<unknown>(null);
  useEffect(() => {
    let live = true;
    setError(null);
    api<Studio>("/sources/" + source.id + "/studio", {
      datasetId: report?.datasetId,
      periodStart: periodStart || undefined,
      periodEnd: periodEnd || undefined,
    })
      .then((s) => live && setStudio(s))
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [source.id, report?.datasetId, periodStart, periodEnd]);
  return { studio, error };
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
/** The account pattern: median of the other entities in the same group (at least two). */
export function benchmark(studio: Studio, e: StudioEntity, metric: string) {
  const peers = studio.entities.filter(
    (x) => x.group === e.group && x.key !== e.key && x.values[metric] != null,
  );
  if (peers.length < 2) return null;
  return {
    value: median(peers.map((p) => p.values[metric]!)),
    n: peers.length,
  };
}
const MIN_SAMPLE = 100;
const small = (e: StudioEntity, m: StudioMetric) =>
  m.unit === "percent" &&
  e.sample[m.id] != null &&
  (e.sample[m.id] as number) < MIN_SAMPLE;

function delta(m: StudioMetric, v: number | null, b: number | null) {
  if (v == null || b == null) return null;
  const diff = v - b;
  const sign = diff >= 0 ? "+" : "−";
  const text =
    m.unit === "percent"
      ? `${sign}${Math.round(Math.abs(diff) * 10) / 10} pts`
      : b
        ? `${sign}${Math.round(Math.abs(diff / b) * 1000) / 10}%`
        : `${sign}${fmtValue(Math.abs(diff), m.unit)}`;
  const tone =
    Math.abs(diff) < 1e-9 || !m.better
      ? "neutral"
      : diff > 0 === (m.better === "higher")
        ? "good"
        : "bad";
  return { text, tone, up: diff > 0, flat: Math.abs(diff) < 1e-9 };
}

/* ------------------------------- flow diagram ------------------------------- */

/** Columns of nodes joined by bands whose width follows the number of people or visits. */
export function FlowDiagram({ flow, title }: { flow: Flow; title: string }) {
  const W = 960,
    nodeW = 14,
    gap = 16,
    top = 30;
  const cols = flow.columns.length;
  const byCol = flow.columns.map((_, i) =>
    flow.nodes.filter((n) => n.column === i),
  );
  const maxTotal = Math.max(
    1,
    ...byCol.map((c) => c.reduce((t, n) => t + Math.max(n.value, 0), 0)),
  );
  const maxCount = Math.max(1, ...byCol.map((c) => c.length));
  // Each node gets at least one label line of space, so labels never overlap.
  const minSlot = 20;
  const H = Math.max(220, Math.min(620, 60 + maxCount * 50));
  const usable = H - top - 10 - (gap + minSlot) * (maxCount - 1);
  const scale = usable / maxTotal;
  const x = (c: number) =>
    cols === 1 ? 40 : 40 + (c * (W - 300)) / Math.max(1, cols - 1);
  const pos = new Map<string, { x: number; y: number; h: number; i: number }>();
  let bottom = top;
  byCol.forEach((nodes, c) => {
    let y = top;
    nodes.forEach((n, i) => {
      const h = Math.max(4, n.value * scale);
      pos.set(n.id, { x: x(c), y, h, i });
      y += Math.max(h, minSlot) + gap;
    });
    bottom = Math.max(bottom, y - gap);
  });
  const viewH = Math.min(H, bottom + 12);
  const color = (id: string) => {
    const idx = flow.nodes.findIndex((n) => n.id === id);
    return SERIES[idx % SERIES.length];
  };
  // Bands leave and enter each node in the vertical order of the node at the other end, so they
  // cross as little as possible.
  const links = flow.links.filter(
    (l) => pos.has(l.from) && pos.has(l.to) && l.value > 0,
  );
  const width = (v: number) => Math.max(1.5, v * scale);
  const outOff = new Map<(typeof links)[number], number>(),
    inOff = new Map<(typeof links)[number], number>();
  for (const [key, other, store] of [
    ["from", "to", outOff],
    ["to", "from", inOff],
  ] as const) {
    const byNode = new Map<string, typeof links>();
    for (const l of links)
      byNode.set(l[key], [...(byNode.get(l[key]) || []), l]);
    for (const list of byNode.values()) {
      let used = 0;
      for (const l of [...list].sort(
        (a, b) => pos.get(a[other])!.y - pos.get(b[other])!.y,
      )) {
        store.set(l, used);
        used += width(l.value);
      }
    }
  }
  const bands = links.map((l) => {
    const a = pos.get(l.from)!,
      b = pos.get(l.to)!;
    const w = width(l.value);
    const ay = a.y + outOff.get(l)!,
      by = b.y + inOff.get(l)!;
    const x1 = a.x + nodeW,
      x2 = b.x,
      mx = (x1 + x2) / 2;
    return {
      l,
      d: `M${x1},${ay} C${mx},${ay} ${mx},${by} ${x2},${by} L${x2},${by + w} C${mx},${by + w} ${mx},${ay + w} ${x1},${ay + w} Z`,
      fill: color(l.from),
    };
  });
  return (
    <figure className="flow">
      <svg
        viewBox={`0 0 ${W} ${viewH}`}
        role="img"
        aria-label={`${title}: flow diagram. The list below gives every path.`}
      >
        {flow.columns.map((c, i) => (
          <text key={c} x={x(i)} y={14} className="flow-col">
            {c}
          </text>
        ))}
        {bands.map((b, i) => (
          <path key={i} d={b.d} fill={b.fill} opacity={0.28}>
            <title>
              {`${flow.nodes.find((n) => n.id === b.l.from)?.label} → ${flow.nodes.find((n) => n.id === b.l.to)?.label}: ${b.l.value} ${flow.unit}`}
            </title>
          </path>
        ))}
        {flow.nodes.map((n) => {
          const p = pos.get(n.id)!;
          return (
            <g key={n.id}>
              <rect
                x={p.x}
                y={p.y}
                width={nodeW}
                height={p.h}
                rx={3}
                fill={color(n.id)}
              >
                <title>{`${n.label}: ${n.value} ${flow.unit}`}</title>
              </rect>
              <text
                x={p.x + nodeW + 8}
                y={p.y + Math.max(p.h, 12) / 2 + 4}
                className="flow-label"
              >
                {(n.label.length > 34 ? n.label.slice(0, 33) + "…" : n.label) +
                  " · " +
                  n.value.toLocaleString("en")}
              </text>
            </g>
          );
        })}
      </svg>
      {flow.note && <figcaption className="muted">{flow.note}</figcaption>}
      <details className="chart-table">
        <summary>Show as list</summary>
        <ul className="flow-list">
          {flow.links.map((l, i) => (
            <li key={i}>
              {flow.nodes.find((n) => n.id === l.from)?.label} →{" "}
              {flow.nodes.find((n) => n.id === l.to)?.label}:{" "}
              <b>{l.value.toLocaleString("en")}</b> {flow.unit}
            </li>
          ))}
        </ul>
      </details>
    </figure>
  );
}

/* ------------------------------- email preview ------------------------------- */

/**
 * Untrusted email HTML in a frame with no scripts, forms or same-origin access. Remote images
 * (which can include tracking pixels) load only when asked.
 */
/** Short fingerprint of the preview document (changes whenever the email changes). */
const docKey = (doc: string) => {
  let h = 0;
  for (let i = 0; i < doc.length; i++) h = (h * 31 + doc.charCodeAt(i)) | 0;
  return doc.length + ":" + h;
};

export function EmailPreview({
  subject,
  preheader,
  html,
  from,
}: {
  subject: string;
  preheader?: string;
  html: string;
  from?: string;
}) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop"),
    [images, setImages] = useState(false);
  const csp = `default-src 'none'; style-src 'unsafe-inline'; img-src data: ${images ? "https:" : ""}; font-src data:`;
  const doc = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_blank"><style>body{margin:0;padding:12px;font-family:Arial,Helvetica,sans-serif}img{max-width:100%;height:auto}</style></head><body>${html}</body></html>`;
  return (
    <div className="email-preview">
      <div className="preview-bar">
        <div className="seg" role="group" aria-label="Preview size">
          <button
            className={device === "desktop" ? "active" : ""}
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
          >
            <Monitor size={14} /> Desktop
          </button>
          <button
            className={device === "mobile" ? "active" : ""}
            aria-pressed={device === "mobile"}
            onClick={() => setDevice("mobile")}
          >
            <Smartphone size={14} /> Mobile
          </button>
        </div>
        <label className="checkbox small">
          <input
            type="checkbox"
            checked={images}
            onChange={(e) => setImages(e.target.checked)}
          />
          Load images
        </label>
      </div>
      <div className={"inbox " + device}>
        <div className="inbox-head">
          <b>{from || "Your brand"}</b>
          <span className="subject">{subject || "(no subject)"}</span>
          {preheader && <span className="preheader">{preheader}</span>}
        </div>
        <iframe
          // A new frame for each version of the email: some browsers keep showing the first
          // version when only the content of a sandboxed frame changes.
          key={docKey(doc)}
          title={`Email preview: ${subject || "untitled"}`}
          sandbox="allow-popups"
          srcDoc={doc}
        />
      </div>
    </div>
  );
}

/* ------------------------------- deep dive ------------------------------- */

function EntityPicker({
  studio,
  value,
  onChange,
}: {
  studio: Studio;
  value: string;
  onChange: (k: string) => void;
}) {
  return (
    <Field label={`Choose ${studio.entityLabel.toLowerCase()}`}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {studio.groups.map((g) => {
          const list = studio.entities.filter((e) => e.group === g.id);
          return list.length ? (
            <optgroup key={g.id} label={g.label}>
              {list.map((e) => (
                <option key={e.key} value={e.key}>
                  {e.label}
                </option>
              ))}
            </optgroup>
          ) : null;
        })}
      </select>
    </Field>
  );
}

function KpiCard({
  studio,
  e,
  m,
}: {
  studio: Studio;
  e: StudioEntity;
  m: StudioMetric;
}) {
  const v = e.values[m.id] ?? null;
  const b = benchmark(studio, e, m.id);
  const d = delta(m, v, b?.value ?? null);
  return (
    <div className={"kpi " + (d ? d.tone : "")}>
      <span className="kpi-label">{m.label}</span>
      <strong>{fmtValue(v, m.unit, studio.currency)}</strong>
      {d && (
        <span className={"kpi-delta " + d.tone}>
          {d.flat ? (
            <Minus size={13} />
          ) : d.up ? (
            <ArrowUpRight size={13} />
          ) : (
            <ArrowDownRight size={13} />
          )}
          {d.text} vs account
        </span>
      )}
      <small className="muted">
        {b
          ? `Account pattern ${fmtValue(b.value, m.unit, studio.currency)} (median of ${b.n} other ${studio.entityLabel.toLowerCase()}s)`
          : v == null
            ? "Not in this data"
            : "No account pattern (fewer than two comparable)"}
      </small>
      {small(e, m) && (
        <small className="warn-chip">Small sample (n={e.sample[m.id]})</small>
      )}
    </div>
  );
}

export function DeepDive({
  studio,
  selected,
  onSelect,
  onAsk,
}: {
  studio: Studio;
  selected: string;
  onSelect: (k: string) => void;
  onAsk?: (q: string) => void;
}) {
  const e =
    studio.entities.find((x) => x.key === selected) || studio.entities[0];
  const [all, setAll] = useState(false);
  if (!e)
    return (
      <Empty title={`No ${studio.entityPlural.toLowerCase()} in this data`}>
        Upload exports that include {studio.entityPlural.toLowerCase()} to see a
        deep dive.
      </Empty>
    );
  const shown = (all ? studio.metrics.map((m) => m.id) : studio.headline)
    .map((id) => studio.metrics.find((m) => m.id === id)!)
    .filter((m) => all || e.values[m.id] != null);
  return (
    <div className="deep-dive">
      <section className="studio-hero">
        <div>
          <span className="eyebrow">{studio.entityLabel} deep dive</span>
          <h2>{e.label}</h2>
          <div className="chips">
            {e.tags.map((t) => (
              <span key={t} className="chip">
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="hero-actions">
          <EntityPicker studio={studio} value={e.key} onChange={onSelect} />
          {onAsk && (
            <Button
              onClick={() =>
                onAsk(
                  `Deep dive on ${studio.entityLabel.toLowerCase()} "${e.label}": how does it compare with the account pattern, what explains the gaps, and what should we do next?`,
                )
              }
            >
              <Sparkles size={15} /> Ask AI about this{" "}
              {studio.entityLabel.toLowerCase()}
            </Button>
          )}
        </div>
      </section>
      <div className="kpi-row">
        {shown.map((m) => (
          <KpiCard key={m.id} studio={studio} e={e} m={m} />
        ))}
      </div>
      <button className="link-button" onClick={() => setAll(!all)}>
        {all ? "Show key measures only" : "Show all measures"}
      </button>
      <div className="studio-grid">
        {e.trend && (
          <section className="chart-card">
            <header>
              <h3>{e.trend.title}</h3>
            </header>
            <ChartView chart={e.trend} title={e.trend.title} />
          </section>
        )}
        {e.related?.map((r) => (
          <section className="chart-card" key={r.title}>
            <header>
              <h3>{r.title}</h3>
            </header>
            <ul className="related">
              {r.items.map((it, i) => (
                <li key={i}>
                  <b>{it.label}</b>
                  {it.detail && <span className="muted"> · {it.detail}</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {e.flow && (
        <section className="chart-card wide">
          <header>
            <h3>{e.flow.title}</h3>
          </header>
          <FlowDiagram flow={e.flow} title={e.flow.title} />
        </section>
      )}
      {!!e.previews?.length && (
        <section className="chart-card wide">
          <header>
            <h3>Campaign preview</h3>
          </header>
          <p className="about">
            The email content from your export, as subscribers see it. Images
            load only when you tick "Load images".
          </p>
          <PreviewTabs previews={e.previews} />
        </section>
      )}
      <MeasureTable studio={studio} e={e} />
    </div>
  );
}

function PreviewTabs({
  previews,
}: {
  previews: NonNullable<StudioEntity["previews"]>;
}) {
  const [i, setI] = useState(0);
  const p = previews[Math.min(i, previews.length - 1)]!;
  return (
    <>
      {previews.length > 1 && (
        <div className="seg" role="group" aria-label="Email">
          {previews.map((x, j) => (
            <button
              key={j}
              className={j === i ? "active" : ""}
              onClick={() => setI(j)}
            >
              {x.name}
            </button>
          ))}
        </div>
      )}
      <EmailPreview subject={p.subject} html={p.html} />
    </>
  );
}

function MeasureTable({ studio, e }: { studio: Studio; e: StudioEntity }) {
  return (
    <details className="chart-table measure-table">
      <summary>How each measure is calculated</summary>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Measure</th>
              <th>This {studio.entityLabel.toLowerCase()}</th>
              <th>Account pattern</th>
              <th>Calculation</th>
            </tr>
          </thead>
          <tbody>
            {studio.metrics.map((m) => {
              const b = benchmark(studio, e, m.id);
              return (
                <tr key={m.id}>
                  <td>{m.label}</td>
                  <td className="numeric">
                    {fmtValue(e.values[m.id], m.unit, studio.currency)}
                  </td>
                  <td className="numeric">
                    {b ? fmtValue(b.value, m.unit, studio.currency) : "—"}
                  </td>
                  <td className="muted">{m.formula}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/* ------------------------------- compare ------------------------------- */

export function HeadToHead({ studio }: { studio: Studio }) {
  const first = studio.groups.find((g) =>
    studio.entities.some((e) => e.group === g.id),
  );
  const inGroup = studio.entities.filter((e) => e.group === first?.id);
  const [a, setA] = useState(inGroup[0]?.key || ""),
    [b, setB] = useState(inGroup[1]?.key || "");
  const A = studio.entities.find((e) => e.key === a),
    B = studio.entities.find((e) => e.key === b);
  if (studio.entities.length < 2)
    return (
      <Empty title="Two are needed for a head-to-head">
        This data has fewer than two {studio.entityPlural.toLowerCase()}.
      </Empty>
    );
  const metrics = studio.metrics.filter(
    (m) => A?.values[m.id] != null || B?.values[m.id] != null,
  );
  let winsA = 0,
    winsB = 0;
  const rows = metrics.map((m) => {
    const va = A?.values[m.id] ?? null,
      vb = B?.values[m.id] ?? null;
    const comparable =
      va != null &&
      vb != null &&
      !!m.better &&
      !(A && small(A, m)) &&
      !(B && small(B, m));
    const lead =
      comparable && va !== vb
        ? va! > vb! === (m.better === "higher")
          ? "a"
          : "b"
        : null;
    if (lead === "a") winsA++;
    if (lead === "b") winsB++;
    const max = Math.max(Math.abs(va ?? 0), Math.abs(vb ?? 0), 1e-9);
    return { m, va, vb, lead, comparable, max };
  });
  return (
    <div className="battle">
      <div className="battle-head">
        <div className="side a">
          <Field label="Left">
            <select value={a} onChange={(e) => setA(e.target.value)}>
              {studio.entities.map((e) => (
                <option key={e.key} value={e.key} disabled={e.key === b}>
                  {e.label}
                </option>
              ))}
            </select>
          </Field>
          <strong className="score">{winsA}</strong>
          <span className="muted">measures ahead</span>
        </div>
        <div className="vs">VS</div>
        <div className="side b">
          <Field label="Right">
            <select value={b} onChange={(e) => setB(e.target.value)}>
              {studio.entities.map((e) => (
                <option key={e.key} value={e.key} disabled={e.key === a}>
                  {e.label}
                </option>
              ))}
            </select>
          </Field>
          <strong className="score">{winsB}</strong>
          <span className="muted">measures ahead</span>
        </div>
      </div>
      {A && B && A.group !== B.group && (
        <p className="warn-chip">
          These are different kinds of {studio.entityPlural.toLowerCase()};
          compare with care.
        </p>
      )}
      <div className="battle-rows" role="table" aria-label="Head-to-head">
        {rows.map((r) => (
          <div className="battle-row" role="row" key={r.m.id}>
            <div
              className={"cell a " + (r.lead === "a" ? "lead" : "")}
              role="cell"
            >
              <span>{fmtValue(r.va, r.m.unit, studio.currency)}</span>
              <i
                style={{
                  width: `${(Math.abs(r.va ?? 0) / r.max) * 100}%`,
                }}
              />
            </div>
            <div className="metric" role="rowheader">
              {r.m.label}
              {!r.comparable && r.m.better && r.va != null && r.vb != null && (
                <small className="muted">small sample: no winner</small>
              )}
            </div>
            <div
              className={"cell b " + (r.lead === "b" ? "lead" : "")}
              role="cell"
            >
              <i
                style={{
                  width: `${(Math.abs(r.vb ?? 0) / r.max) * 100}%`,
                }}
              />
              <span>{fmtValue(r.vb, r.m.unit, studio.currency)}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="muted small">
        A side is ahead on a measure only when both values exist, the direction
        is clear and each rate rests on at least {MIN_SAMPLE} people or visits.
        Measured differences are not proof of cause.
      </p>
    </div>
  );
}

export function Portfolio({
  studio,
  onOpen,
}: {
  studio: Studio;
  onOpen: (key: string) => void;
}) {
  const groups = studio.groups.filter((g) =>
    studio.entities.some((e) => e.group === g.id),
  );
  const [group, setGroup] = useState(groups[0]?.id || ""),
    [sort, setSort] = useState<{ id: string; desc: boolean }>({
      id: studio.headline[0] || "",
      desc: true,
    });
  const list = studio.entities.filter((e) => e.group === group);
  const cols = studio.headline
    .map((id) => studio.metrics.find((m) => m.id === id)!)
    .filter((m) => list.some((e) => e.values[m.id] != null));
  const med = Object.fromEntries(
    cols.map((m) => {
      const vs = list
        .map((e) => e.values[m.id])
        .filter((v): v is number => v != null);
      return [m.id, vs.length >= 3 ? median(vs) : null];
    }),
  );
  const sorted = [...list].sort((x, y) => {
    const a = x.values[sort.id] ?? -Infinity,
      b = y.values[sort.id] ?? -Infinity;
    return sort.desc ? b - a : a - b;
  });
  const tint = (m: StudioMetric, v: number | null) => {
    const b = med[m.id];
    if (v == null || b == null || !m.better || b === 0) return undefined;
    const rel = (v - b) / Math.abs(b);
    const good = rel > 0 === (m.better === "higher");
    const a = Math.min(0.32, Math.abs(rel) * 0.4);
    return good ? `rgba(27,175,122,${a})` : `rgba(227,73,72,${a})`;
  };
  return (
    <div className="portfolio">
      {groups.length > 1 && (
        <div className="seg" role="group" aria-label="Group">
          {groups.map((g) => (
            <button
              key={g.id}
              className={g.id === group ? "active" : ""}
              onClick={() => setGroup(g.id)}
            >
              {g.label}
            </button>
          ))}
        </div>
      )}
      <div className="table-wrap">
        <table className="portfolio-table">
          <thead>
            <tr>
              <th>{studio.entityLabel}</th>
              {cols.map((m) => (
                <th key={m.id}>
                  <button
                    className="sort"
                    onClick={() =>
                      setSort({
                        id: m.id,
                        desc: sort.id === m.id ? !sort.desc : true,
                      })
                    }
                  >
                    {m.label}
                    {sort.id === m.id &&
                      (sort.desc ? (
                        <ChevronDown size={13} />
                      ) : (
                        <ChevronUp size={13} />
                      ))}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((e) => (
              <tr key={e.key}>
                <td>
                  <button className="link-button" onClick={() => onOpen(e.key)}>
                    {e.label}
                  </button>
                </td>
                {cols.map((m) => (
                  <td
                    key={m.id}
                    className="numeric"
                    style={{ background: tint(m, e.values[m.id] ?? null) }}
                  >
                    {fmtValue(e.values[m.id], m.unit, studio.currency)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">
        Green and red shading compares each value with the median of this list
        (shown when at least three have a value). Click a name for its deep
        dive.
      </p>
    </div>
  );
}

export function StudioCompare({
  studio,
  onOpen,
}: {
  studio: Studio;
  onOpen: (key: string) => void;
}) {
  const [mode, setMode] = useState<"vs2" | "all">("vs2");
  return (
    <Panel
      title={
        mode === "vs2"
          ? "Head-to-head"
          : `All ${studio.entityPlural.toLowerCase()}`
      }
      subtitle={
        mode === "vs2"
          ? `Two ${studio.entityPlural.toLowerCase()} side by side, measure by measure.`
          : `Every ${studio.entityLabel.toLowerCase()} on the key measures, shaded against the median.`
      }
      extra={
        <div className="seg" role="group" aria-label="Comparison view">
          <button
            className={mode === "vs2" ? "active" : ""}
            onClick={() => setMode("vs2")}
          >
            VS 2
          </button>
          <button
            className={mode === "all" ? "active" : ""}
            onClick={() => setMode("all")}
          >
            VS all
          </button>
        </div>
      }
    >
      {mode === "vs2" ? (
        <HeadToHead studio={studio} />
      ) : (
        <Portfolio studio={studio} onOpen={onOpen} />
      )}
    </Panel>
  );
}

/* ------------------------------- Eloqua: email builder ------------------------------- */

type BlockType =
  "heading" | "text" | "button" | "image" | "divider" | "columns" | "bullets";
type Block = {
  id: string;
  type: BlockType;
  text: string;
  url: string;
  /** Right-hand column of a 2-column module. */
  text2?: string;
  url2?: string;
};
const BLOCK_LABEL: Record<BlockType, string> = {
  heading: "Heading",
  text: "Text",
  button: "Button",
  image: "Image",
  divider: "Divider",
  columns: "2 columns",
  bullets: "Bullet list",
};
type Starter = {
  subject: string;
  preheader: string;
  theme?: string;
  blocks: Omit<Block, "id">[];
};
/** General starting points; buttons point to the client's own pages (never a placeholder site). */
function genericStarters(
  home: (k: "home" | "contact" | "news") => string,
): Record<string, Starter> {
  return {
    blank: { subject: "", preheader: "", blocks: [] },
    webinar: {
      subject: "Join our live webinar",
      preheader: "Save your seat: 45 minutes, practical answers.",
      blocks: [
        { type: "heading", text: "Join our live webinar", url: "" },
        {
          type: "text",
          text: "In 45 minutes we show how teams like yours solve this, with time for your questions.",
          url: "",
        },
        {
          type: "bullets",
          text: "What is changing and why it matters\nPractical next steps for your team\nLive questions and answers",
          url: "",
        },
        { type: "button", text: "Save my seat", url: home("contact") },
      ],
    },
    newsletter: {
      subject: "This month: ideas worth your time",
      preheader: "Short reads picked for you.",
      blocks: [
        { type: "heading", text: "This month", url: "" },
        {
          type: "text",
          text: "Short ideas from our team, chosen for people in your role.",
          url: "",
        },
        {
          type: "columns",
          text: "Idea one\nA sentence about the first idea.",
          url: home("news"),
          text2: "Idea two\nA sentence about the second idea.",
          url2: home("home"),
        },
        { type: "button", text: "Read more", url: home("news") },
      ],
    },
    product: {
      subject: "New: what changed and why it matters",
      preheader: "The update in one minute.",
      blocks: [
        { type: "heading", text: "What's new", url: "" },
        {
          type: "text",
          text: "Here is what changed, who it helps and how to start.",
          url: "",
        },
        { type: "button", text: "See what's new", url: home("home") },
      ],
    },
  };
}
/** Client emails in each brand kit, using only facts and pages from the official websites. */
function clientStarters(b: Brand): Record<string, Starter & { label: string }> {
  const L = (k: string) => linkUrl(b, k);
  if (b.template === "endeavour-group")
    return {
      "eg-update": {
        label: "Endeavour Group – news update",
        theme: "endeavour-group",
        subject: "News from Endeavour Group",
        preheader: "Creating a more sociable future, together.",
        blocks: [
          {
            type: "heading",
            text: "Creating a more sociable future, together",
            url: "",
          },
          {
            type: "text",
            text: "Endeavour Group is Australia's largest retail drinks network and portfolio of licensed hotels.",
            url: "",
          },
          {
            type: "bullets",
            text: "A network of retail drinks stores and licensed hotels across Australia\nA team of about 30,000 people\nAn AI insights engine for the drinks industry, launched with Quantium",
            url: "",
          },
          {
            type: "columns",
            text: "Our brands\nThe retail and hotel brands in our network.",
            url: L("EG_BRANDS"),
            text2:
              "Sustainability\nOur responsibility and community commitments.",
            url2: L("EG_RESPONSIBILITY"),
          },
          { type: "button", text: "Read the latest news", url: L("EG_NEWS") },
        ],
      },
      "eg-welcome": {
        label: "Endeavour Group – welcome",
        theme: "endeavour-group",
        subject: "Welcome to Endeavour Group updates",
        preheader: "Who we are, our brands and our people.",
        blocks: [
          { type: "heading", text: "Welcome to Endeavour Group", url: "" },
          {
            type: "text",
            text: "Thank you for subscribing. Our purpose is to create a more sociable future, together. Here is where to start.",
            url: "",
          },
          {
            type: "columns",
            text: "About us\nWho we are and what we stand for.",
            url: L("EG_ABOUT"),
            text2: "Our brands\nThe retail and hotel brands in our network.",
            url2: L("EG_BRANDS"),
          },
          {
            type: "columns",
            text: "Careers\nJoin a team of about 30,000 people.",
            url: L("EG_CAREERS"),
            text2: "Investors\nResults, reports and announcements.",
            url2: L("EG_INVESTORS"),
          },
          {
            type: "button",
            text: "Visit endeavourgroup.com.au",
            url: L("EG_HOME"),
          },
        ],
      },
      "eg-responsibility": {
        label: "Endeavour Group – responsibility and sustainability",
        theme: "endeavour-group",
        subject: "Our responsibility and sustainability update",
        preheader: "How we support responsible drinking, safer venues and our communities.",
        blocks: [
          {
            type: "heading",
            text: "Responsibility and sustainability",
            url: "",
          },
          {
            type: "text",
            text: "Across our stores and hotels we support the responsible service of alcohol and the communities we are part of.",
            url: "",
          },
          {
            type: "columns",
            text: "Responsibility and community\nOur commitments in stores, hotels and communities.",
            url: L("EG_RESPONSIBILITY"),
            text2: "Sustainability\nOur approach and progress.",
            url2: L("EG_SUSTAINABILITY"),
          },
          { type: "button", text: "Read our reports", url: L("EG_REPORTS") },
        ],
      },
    };
  if (b.template === "amil-dental")
    return {
      "amil-plans": {
        label: "Amil Dental – dental plans",
        theme: "amil-dental",
        subject: "Care for your smile, any time of day",
        preheader: "24-hour support and accredited dentists across Brazil.",
        blocks: [
          { type: "heading", text: "Your smile, with Amil Dental", url: "" },
          {
            type: "text",
            text: "Get help when you need it, with a 24-hour customer service centre and a 24-hour dental emergency service.",
            url: "",
          },
          {
            type: "bullets",
            text: "Accredited dentists across Brazil\nX-rays, including panoramic X-rays, in all plans\nContract online; use the plan 24 hours after payment is confirmed",
            url: "",
          },
          {
            type: "columns",
            text: "For you and your family\nIndividual and family plans, contracted online.",
            url: L("AMIL_PLANS_FAMILY"),
            text2: "For companies\nPlans for small and medium companies.",
            url2: L("AMIL_PLANS_BUSINESS"),
          },
          {
            type: "button",
            text: "Explore dental plans",
            url: L("AMIL_PLANS_FAMILY"),
          },
        ],
      },
      "amil-benefits": {
        label: "Amil Dental – member benefits",
        theme: "amil-dental",
        subject: "Make the most of your Amil Dental plan",
        preheader: "Member benefits listed on the official website.",
        blocks: [
          { type: "heading", text: "Your member benefits", url: "" },
          {
            type: "bullets",
            text: "Book a first appointment in the app (selected cities in RJ and SP)\nExclusive conditions on Invisalign aligners\nA pharmacy discount",
            url: "",
          },
          {
            type: "columns",
            text: "Member area\nManage your plan online.",
            url: L("AMIL_MEMBER"),
            text2:
              "Need help?\nOur 24-hour customer service centre is here for you.",
            url2: L("AMIL_CONTACT"),
          },
          { type: "button", text: "See all benefits", url: L("AMIL_BENEFITS") },
        ],
      },
    };
  if (!b.displayName || !b.website) return {};
  // Other accounts: emails for the industry the official website describes, with its own pages.
  const n = b.displayName;
  const ind = industryProfile(b.industry);
  const x = (v: string) => named(v, n);
  const site = b.website;
  const pages = (b.links || []).filter(
    (l) => /^https:\/\//i.test(l.url) && l.url.replace(/\/$/, "") !== site.replace(/\/$/, ""),
  );
  const two: Omit<Block, "id">[] =
    pages.length >= 2
      ? [
          {
            type: "columns",
            text: `${pages[0].label}\nSee ${pages[0].label.toLowerCase()} on the official website.`,
            url: pages[0].url,
            text2: `${pages[1].label}\nSee ${pages[1].label.toLowerCase()} on the official website.`,
            url2: pages[1].url,
          },
        ]
      : [];
  const about = b.summary || `Explore ${ind.offering} from ${n}.`;
  const legal: Omit<Block, "id">[] = ind.legal ? [{ type: "text", text: ind.legal, url: "" }] : [];
  return {
    client: {
      label: `${n} – news`,
      subject: `News from ${n}`,
      preheader: b.summary || "Our latest update.",
      blocks: [
        { type: "heading", text: `News from ${n}`, url: "" },
        { type: "text", text: b.summary || "Here is our latest update.", url: "" },
        ...two,
        { type: "button", text: "Visit our website", url: site },
      ],
    },
    "client-explore": {
      label: `${n} – ${ind.offering}`,
      subject: x(ind.journeys.engagement[0]),
      preheader: about,
      blocks: [
        { type: "heading", text: x(ind.journeys.engagement[0]), url: "" },
        { type: "text", text: about, url: "" },
        { type: "bullets", text: ind.guide.join("\n"), url: "" },
        { type: "button", text: ind.journeys.engagement[4], url: pages[0]?.url || site },
        ...legal,
      ],
    },
    "client-welcome": {
      label: `${n} – welcome`,
      subject: x(ind.journeys.welcome[0]),
      preheader: `Where to start with ${n}.`,
      blocks: [
        { type: "heading", text: x(ind.journeys.welcome[0]), url: "" },
        { type: "text", text: `Thank you for choosing ${n}. Here is where to start.`, url: "" },
        ...two,
        { type: "button", text: ind.journeys.welcome[4], url: site },
      ],
    },
    "client-retention": {
      label: `${n} – stay with us`,
      subject: x(ind.journeys.retention[0]),
      preheader: x(ind.journeys.retention[1]),
      blocks: [
        { type: "heading", text: x(ind.journeys.retention[0]), url: "" },
        {
          type: "text",
          text: `${x(ind.journeys.retention[1])}. ${ind.guide[0]}, then ${ind.guide[2].charAt(0).toLowerCase()}${ind.guide[2].slice(1)}.`,
          url: "",
        },
        { type: "button", text: ind.journeys.retention[4], url: pages[1]?.url || pages[0]?.url || site },
        ...legal,
      ],
    },
  };
}
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const safeUrl = (u: string) => (/^https:\/\//i.test(u.trim()) ? u.trim() : "#");
let blockSeq = 0;
const newId = () => "b" + ++blockSeq;

/** The client's look for emails: brand kit, logo (as image data), link table and legal line. */
export interface EmailKit {
  logo?: string;
  color?: string;
  accent?: string;
  website?: string;
  legal?: string;
  theme?: EmailTheme;
  links?: ClientLink[];
}
/** The client's email kit for a brand theme (its first kit by default). */
export function useEmailKit(themeId?: string): EmailKit {
  const client = useClientBrand();
  const themes = useMemo(() => emailThemes(client), [client]);
  const theme = themes.find((t) => t.id === themeId) || themes[0];
  const logo = useLogoData(theme?.logo || client.logos?.primary);
  return useMemo(
    () => ({
      logo,
      color: client.color,
      accent: client.accent,
      website: client.website,
      legal: sectorLegal(client),
      theme,
      links: clientLinks(client),
    }),
    [logo, client, theme],
  );
}
const SERIF = "Georgia,'Times New Roman',serif",
  SANS = "Arial,Helvetica,sans-serif";
/** Column text: the first line is its title, the rest its copy. */
const splitCol = (s = "") => {
  const [title = "", ...rest] = s.split("\n");
  return { title: title.trim(), body: rest.join("\n").trim() };
};
export function emailHtml(blocks: Block[], brand: string, kit: EmailKit = {}) {
  const t = kit.theme;
  const ink = t?.ink || kit.color || "#1d1d1f",
    button = t?.button || kit.accent || kit.color || "#c74634",
    buttonInk = t?.buttonInk || "#fff",
    radius = t ? t.radius : 6,
    head = t?.font === "serif" ? SERIF : SANS,
    chev = t?.chevron ? " &rsaquo;" : "",
    panel = t?.panel || "#f4f4f2";
  const link = (url: string, label: string) =>
    `<a href="${esc(safeUrl(url))}" style="color:${ink};font-weight:bold;text-decoration:none;border-bottom:2px solid ${t?.accent || button}">${esc(label)}${chev}</a>`;
  const col = (text = "", url = "") => {
    const { title, body } = splitCol(text);
    // Short titles read as "Explore news"; longer ones get a plain "Find out more".
    const cta =
      title.length <= 14 && !/^for\b/i.test(title)
        ? `Explore ${/^my\b/i.test(title) ? title : title.toLowerCase()}`
        : "Find out more";
    return `<td valign="top" width="50%" style="background:${panel};padding:18px;border-radius:${Math.min(radius, 12)}px"><div>${title ? `<h3 style="font-family:${head};font-size:18px;line-height:1.3;margin:0 0 6px;color:${ink}">${esc(title)}</h3>` : ""}${body ? `<p style="font-size:14px;line-height:1.55;margin:0 0 12px;color:#3a3a3c">${esc(body).replace(/\n/g, "<br>")}</p>` : ""}${url ? link(url, cta) : ""}</div></td>`;
  };
  const body = blocks
    .map((b) => {
      if (b.type === "heading")
        return `<h1 style="font-family:${head};font-size:${t?.font === "serif" ? 28 : 24}px;line-height:1.25;margin:0 0 12px;color:${ink};font-weight:${t?.font === "serif" ? "normal" : "bold"}">${esc(b.text)}</h1>`;
      if (b.type === "text")
        return `<p style="font-size:15px;line-height:1.6;margin:0 0 14px;color:#3a3a3c">${esc(b.text).replace(/\n/g, "<br>")}</p>`;
      if (b.type === "bullets") {
        const items = b.text
          .split("\n")
          .map((x) => x.replace(/^\s*[-•*]\s*/, "").trim())
          .filter(Boolean);
        return `<ul style="margin:0 0 16px;padding:0 0 0 20px;color:#3a3a3c;font-size:15px;line-height:1.6">${items.map((x) => `<li style="margin:0 0 6px;padding-left:4px"><span style="color:#3a3a3c">${esc(x)}</span></li>`).join("")}</ul>`;
      }
      if (b.type === "columns")
        return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;border-spacing:12px 0;margin:6px -12px 18px;width:calc(100% + 24px)"><tr>${col(b.text, b.url)}${col(b.text2, b.url2)}</tr></table>`;
      if (b.type === "button")
        return `<p style="margin:20px 0;${t ? "text-align:center" : ""}"><a href="${esc(safeUrl(b.url))}" style="display:inline-block;background:${button};color:${buttonInk};text-decoration:none;padding:13px 26px;border-radius:${radius}px;font-weight:bold;font-family:${SANS}">${esc(b.text || "Learn more")}${chev}</a></p>`;
      if (b.type === "image")
        return `<p style="margin:0 0 14px"><img src="${esc(safeUrl(b.url))}" alt="${esc(b.text)}" style="max-width:100%;border-radius:${Math.min(radius, 8)}px"></p>`;
      return `<hr style="border:0;border-top:1px solid #e5e5e5;margin:20px 0">`;
    })
    .join("\n");
  const site =
    kit.website && /^https:\/\//i.test(kit.website)
      ? ` · <a href="${esc(kit.website)}" style="color:#8a8a8e">${esc(kit.website.replace(/^https:\/\/(www\.)?/i, "").replace(/\/$/, ""))}</a>`
      : "";
  const legal = kit.legal
    ? `<p style="font-size:11px;color:#8a8a8e;margin:8px 0 0">${esc(kit.legal)}</p>`
    : "";
  if (!t) {
    const header = kit.logo
      ? `<div style="padding:0 0 18px;margin:0 0 22px;border-bottom:3px solid ${button}"><img src="${esc(kit.logo)}" alt="${esc(brand)}" style="height:40px;width:auto;display:block"></div>`
      : "";
    return `<div style="background:#f4f4f2;padding:24px 0"><div style="max-width:600px;margin:0 auto;background:#fff;padding:32px;border-radius:8px">${header}${body}<p style="font-size:12px;color:#8a8a8e;margin-top:28px;border-top:1px solid #eee;padding-top:14px">${esc(brand)}${site} · You receive this email because you subscribed. <a href="#unsubscribe" style="color:#8a8a8e">Unsubscribe</a></p>${legal}</div></div>`;
  }
  const url = (k: string) => kit.links?.find((l) => l.key === k)?.url || "";
  const home = url(t.homeKey) || kit.website || "";
  // The footer names the brand's own website (e.g. endeavourgroup.com.au).
  const ownSite = home
    ? ` · <a href="${esc(safeUrl(home))}" style="color:#8a8a8e">${esc(home.replace(/^https:\/\/(www\.)?/i, "").replace(/\/.*$/, ""))}</a>`
    : site;
  const logo = kit.logo
    ? `<img src="${esc(kit.logo)}" alt="${esc(t.label)}" style="height:36px;width:auto;display:inline-block;vertical-align:middle">`
    : `<span style="font-family:${head};font-size:24px;color:${t.bandInk}">${esc(t.label)}</span>`;
  const light = /^#fff(fff)?$/i.test(t.band);
  const band = `<div style="background:${t.band};padding:18px 24px;text-align:center${light ? `;border-bottom:${t.nav?.length ? "1px solid #e6e6e6" : `3px solid ${t.button}`}` : ""}">${home ? `<a href="${esc(safeUrl(home))}">${logo}</a>` : logo}</div>`;
  const nav = t.nav?.length
    ? `<div style="background:${t.band};border-top:1px solid rgba(255,255,255,.18);${light ? `border-bottom:3px solid ${t.button};` : ""}padding:9px 12px;text-align:center;font-family:${SANS};font-size:13px">${t.nav
        .filter((n) => url(n.key))
        .map(
          (n) =>
            `<a href="${esc(safeUrl(url(n.key)))}" style="color:${t.bandInk};text-decoration:none;margin:0 10px;letter-spacing:.02em">${esc(n.label)}</a>`,
        )
        .join("")}</div>`
    : "";
  // The sector legal line in the footer already covers it; the box is only for clients without one.
  const notice =
    t.notice && !kit.legal
      ? `<p style="font-size:12px;line-height:1.5;color:#55555a;background:${panel};padding:10px 14px;border-radius:4px;margin:22px 0 0">${esc(t.notice)}</p>`
      : "";
  return `<div style="background:${t.canvas};padding:24px 0;font-family:${SANS}"><div style="max-width:600px;margin:0 auto;background:#fff;overflow:hidden;border-radius:${Math.min(radius, 10)}px">${band}${nav}<div style="padding:30px 32px 8px">${body}${notice}</div><div style="padding:18px 32px 26px;border-top:1px solid #eee;margin-top:20px"><p style="font-size:12px;color:#8a8a8e;margin:0">${esc(brand)}${ownSite} · You receive this email because you subscribed. <a href="#unsubscribe" style="color:#8a8a8e">Unsubscribe</a></p>${legal}</div></div></div>`;
}

export function emailChecks(
  subject: string,
  preheader: string,
  blocks: Block[],
) {
  const out: { ok: boolean; text: string }[] = [];
  out.push({
    ok: subject.trim().length > 0 && subject.length <= 60,
    text: subject.trim()
      ? `Subject is ${subject.length} characters (aim for 60 or fewer)`
      : "Add a subject line",
  });
  out.push({
    ok: preheader.length >= 30 && preheader.length <= 130,
    text: preheader
      ? `Preheader is ${preheader.length} characters (30–130 reads well)`
      : "Add a preheader: it shows next to the subject in the inbox",
  });
  const buttons = blocks.filter((b) => b.type === "button");
  out.push({
    ok: buttons.length >= 1,
    text: buttons.length
      ? `${buttons.length} call-to-action button(s)`
      : "Add one clear call-to-action button",
  });
  const badLinks = blocks.filter(
    (b) =>
      (b.type === "button" || b.type === "image") &&
      !/^https:\/\//i.test(b.url.trim()),
  );
  out.push({
    ok: !badLinks.length,
    text: badLinks.length
      ? `${badLinks.length} link(s) or image(s) without an https:// address`
      : "All links and images use https://",
  });
  const noAlt = blocks.filter((b) => b.type === "image" && !b.text.trim());
  out.push({
    ok: !noAlt.length,
    text: noAlt.length
      ? `${noAlt.length} image(s) without alt text`
      : "Images have alt text",
  });
  out.push({
    ok: true,
    text: "Unsubscribe link and sender line are added in the footer",
  });
  return out;
}

/** Choose a link by page name from the client's link table, or type another address. */
function LinkPicker({
  label,
  value,
  links,
  onChange,
  optional,
}: {
  label: string;
  value: string;
  links: ClientLink[];
  onChange: (u: string) => void;
  optional?: boolean;
}) {
  const known = links.find((l) => l.url === value);
  const [custom, setCustom] = useState(!!value && !known);
  return (
    <div className="link-picker">
      <select
        aria-label={label}
        value={custom ? "__custom" : known ? known.url : ""}
        onChange={(e) => {
          if (e.target.value === "__custom") return setCustom(true);
          setCustom(false);
          onChange(e.target.value);
        }}
      >
        {(optional || !value) && (
          <option value="">{optional ? "No link" : "Choose a page…"}</option>
        )}
        {links.map((l) => (
          <option key={l.key} value={l.url}>
            {l.label}
          </option>
        ))}
        <option value="__custom">Other address…</option>
      </select>
      {custom && (
        <input
          value={value}
          aria-label={`${label} (address)`}
          placeholder="https://"
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {known && (
        <small className="muted link-key">
          {known.key} · {known.url.replace(/^https:\/\/(www\.)?/, "")}
        </small>
      )}
    </div>
  );
}

export function EmailBuilder({
  source,
  report,
  notify,
}: {
  source: Source;
  report: Report | null;
  notify: (m: string) => void;
}) {
  const client = useClientBrand();
  const themes = useMemo(() => emailThemes(client), [client]);
  const links = useMemo(() => clientLinks(client), [client]);
  const ownStarters = useMemo(() => clientStarters(client), [client]);
  const firstOwn = Object.keys(ownStarters)[0];
  const [themeId, setThemeId] = useState(themes[0]?.id);
  const kit = useEmailKit(themeId);
  // General starters link to the client's own pages (contact, news, home), never a placeholder.
  const pageFor = (kind: "home" | "contact" | "news") => {
    const t = kit.theme;
    const prefix = t?.homeKey.split("_")[0] || "";
    const pick = (re: RegExp) =>
      links.find((l) => l.key.startsWith(prefix) && re.test(l.key))?.url;
    const home =
      links.find((l) => l.key === t?.homeKey)?.url || client.website || "";
    if (kind === "contact")
      return (
        pick(/CONTACT/) || links.find((l) => /CONTACT/.test(l.key))?.url || home
      );
    if (kind === "news") return pick(/NEWS/) || home;
    return home;
  };
  const [brand, setBrand] = useState(
      themes[0]?.sender ||
        client.displayName ||
        source.name.replace(/\s*[—-].*$/, ""),
    ),
    [subject, setSubject] = useState(""),
    [preheader, setPreheader] = useState(""),
    [blocks, setBlocks] = useState<Block[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    [instruction, setInstruction] = useState(""),
    [refining, setRefining] = useState(false),
    [refineNote, setRefineNote] = useState(""),
    [proposal, setProposal] = useState<{
      subject: string;
      preheader: string;
      blocks: Block[];
      changes: string[];
      model: string;
      rules: boolean;
    } | null>(null);
  // "Refine with AI": ask for changes in your own words; review the proposal before applying it.
  const refine = async (ask: string) => {
    if (!report)
      return setError(
        Error("Load data first: AI edits use the assessment as evidence."),
      );
    if (!ask.trim()) return;
    setRefining(true);
    setRefineNote("");
    setError(null);
    try {
      const r = await api("/sources/" + source.id + "/email/refine", {
        reportId: report.id,
        instruction: ask.trim(),
        email: {
          subject,
          preheader,
          blocks: blocks.map(({ type, text, url, text2, url2 }) => ({
            type,
            text,
            url,
            ...(type === "columns"
              ? { text2: text2 || "", url2: url2 || "" }
              : {}),
          })),
        },
      });
      if (!r.ok) setRefineNote(r.reason);
      else
        setProposal({
          subject: r.email.subject,
          preheader: r.email.preheader,
          blocks: r.email.blocks.map((b: Omit<Block, "id">) => ({
            ...b,
            id: newId(),
          })),
          changes: r.changes,
          model: r.model,
          rules: r.rules,
        });
    } catch (e) {
      setError(e);
    } finally {
      setRefining(false);
    }
  };
  const applyProposal = () => {
    if (!proposal) return;
    setSubject(proposal.subject);
    setPreheader(proposal.preheader);
    setBlocks(proposal.blocks);
    setProposal(null);
    setInstruction("");
    notify(
      "AI changes applied to the builder. Review them, then Save as draft.",
    );
  };
  const start = (k: string) => {
    const own = ownStarters[k];
    const st = own || genericStarters(pageFor)[k]!;
    if (own?.theme && themes.some((t) => t.id === own.theme)) {
      setThemeId(own.theme);
      setBrand(themes.find((t) => t.id === own.theme)!.sender);
    }
    setSubject(st.subject);
    setPreheader(st.preheader);
    setBlocks(st.blocks.map((b) => ({ ...b, id: newId() })));
  };
  useEffect(() => start(firstOwn || "webinar"), []);
  const html = useMemo(
    () => emailHtml(blocks, brand, kit),
    [blocks, brand, kit],
  );
  const checks = emailChecks(subject, preheader, blocks);
  const set = (id: string, patch: Partial<Block>) =>
    setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const move = (i: number, d: number) =>
    setBlocks((bs) => {
      const n = [...bs];
      const j = i + d;
      if (j < 0 || j >= n.length) return bs;
      [n[i], n[j]] = [n[j]!, n[i]!];
      return n;
    });
  const save = async (useAI: boolean) => {
    if (!report)
      return setError(
        Error("Load data first: a draft is linked to an assessment."),
      );
    setBusy(true);
    setError(null);
    try {
      const r = await api("/sources/" + source.id + "/drafts", {
        draftType: "email_copy",
        reportId: report.id,
        title: subject || "Email draft",
        useAI,
      });
      if (useAI) {
        // Fill the builder from the AI (or rule-based) draft.
        const list: any[] = await api("/sources/" + source.id + "/drafts");
        const d = list.find((x) => x.id === r.id);
        const c =
          typeof d?.content === "string"
            ? JSON.parse(d.content)
            : d?.content || {};
        if (c.subject) setSubject(c.subject);
        if (c.preheader) setPreheader(c.preheader);
        const next: Block[] = [];
        if (c.body)
          String(c.body)
            .split(/\n{2,}/)
            .filter(Boolean)
            .forEach((t) =>
              next.push({
                id: newId(),
                type: "text",
                text: t.replace(/<[^>]+>/g, ""),
                url: "",
              }),
            );
        if (c.cta)
          next.push({
            id: newId(),
            type: "button",
            text: c.cta,
            url: pageFor("home"),
          });
        if (next.length) setBlocks(next);
        notify(
          r.generator === "ai"
            ? "AI draft loaded into the builder. Review it before saving."
            : `AI unavailable (${r.note}); the builder keeps your content.`,
        );
      } else {
        await api(
          "/drafts/" + r.id,
          {
            content: {
              subject,
              preheader,
              body: html.slice(0, 20000),
              cta: blocks.find((b) => b.type === "button")?.text || "",
              notes: "Built in Email Builder. Body holds the email HTML.",
            },
            version: 1,
            note: "Saved from Email Builder",
          },
          "PATCH",
        );
        notify(
          "Saved as a draft. Find it under Follow-up → Drafts for review.",
        );
      }
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="builder">
      <Panel
        title="Email Builder"
        subtitle="Write an email and see it as subscribers will. Saved emails are drafts in this platform for review; nothing is sent or published to Eloqua."
        extra={
          <div className="builder-pickers">
            <Field label="Start from">
              <select
                defaultValue={firstOwn || "webinar"}
                onChange={(e) => start(e.target.value)}
              >
                {Object.entries(ownStarters).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
                <option value="blank">Blank</option>
                <option value="webinar">Webinar invitation</option>
                <option value="newsletter">Newsletter</option>
                <option value="product">Product update</option>
              </select>
            </Field>
            {themes.length > 1 && (
              <Field label="Brand kit">
                <select
                  value={themeId}
                  onChange={(e) => {
                    setThemeId(e.target.value);
                    const t = themes.find((x) => x.id === e.target.value);
                    if (t) setBrand(t.sender);
                  }}
                >
                  {themes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>
        }
      >
        <div className="builder-grid">
          <div className="builder-form">
            <section className="refine-ai" aria-label="Refine with AI">
              <div className="refine-head">
                <span className="refine-icon">
                  <Sparkles size={18} />
                </span>
                <div>
                  <strong>Refine with AI</strong>
                  <small>
                    Ask for changes in your own words. You review every change
                    before it is applied; nothing is saved until you click Save
                    as draft.
                  </small>
                </div>
              </div>
              <div className="refine-chips">
                {[
                  "Make the subject line shorter and clearer",
                  "Make the tone friendlier",
                  "Make the call to action stronger",
                  "Tighten the copy and remove repetition",
                  "Turn the main points into a bullet list",
                  client.template === "endeavour-group"
                    ? "Add a 2-column module linking our brands and careers"
                    : client.template === "amil-dental"
                      ? "Add a 2-column module linking member benefits and payment options"
                      : "Add a 2-column module with two relevant pages",
                  ...(client.sector === "liquor_retail"
                    ? [
                        "Add a responsible-drinking reminder and keep it for adults 18+",
                      ]
                    : client.sector === "dental_health"
                      ? [
                          "Mention the 24-hour support listed on the official website",
                        ]
                      : !client.template && client.industry && client.industry !== "general"
                        ? [industryProfile(client.industry).tips.email]
                        : []),
                  ...(client.displayName
                    ? [
                        `Match the ${client.displayName} brand voice from its website`,
                      ]
                    : []),
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="chip"
                    disabled={refining || !!proposal}
                    onClick={() => {
                      setInstruction(q);
                      void refine(q);
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <textarea
                aria-label="What should change?"
                rows={2}
                maxLength={1000}
                value={instruction}
                placeholder="e.g. Make it about the new season range and keep it under 80 words"
                onChange={(e) => setInstruction(e.target.value)}
              />
              <div className="button-row">
                <Button
                  primary
                  busy={refining}
                  disabled={!!proposal || instruction.trim().length < 3}
                  onClick={() => refine(instruction)}
                >
                  <Sparkles size={15} /> Propose changes
                </Button>
              </div>
              {refineNote && <p className="notice">{refineNote}</p>}
              {proposal && (
                <div className="refine-proposal" aria-label="AI proposal">
                  <b>Proposed changes (not applied yet)</b>
                  <ul>
                    {proposal.changes.length ? (
                      proposal.changes.map((c, i) => <li key={i}>{c}</li>)
                    ) : (
                      <li>See the preview on the right.</li>
                    )}
                    {proposal.subject !== subject && (
                      <li>
                        Subject: “{subject}” → “{proposal.subject}”
                      </li>
                    )}
                  </ul>
                  <small className="muted">
                    {proposal.model} · links only from the client's own pages ·
                    no new numbers
                    {proposal.rules ? " · client marketing rules applied" : ""}
                  </small>
                  <div className="button-row">
                    <Button primary onClick={applyProposal}>
                      Apply changes
                    </Button>
                    <Button onClick={() => setProposal(null)}>Discard</Button>
                  </div>
                </div>
              )}
            </section>
            <Field label="Sender name">
              <input value={brand} onChange={(e) => setBrand(e.target.value)} />
            </Field>
            <Field label="Subject line">
              <input
                value={subject}
                maxLength={150}
                onChange={(e) => setSubject(e.target.value)}
              />
            </Field>
            <Field label="Preheader">
              <input
                value={preheader}
                maxLength={200}
                onChange={(e) => setPreheader(e.target.value)}
              />
            </Field>
            <h3 className="builder-h">Content blocks</h3>
            {blocks.map((b, i) => (
              <div className="block-row" key={b.id}>
                <div className="block-head">
                  <b>{BLOCK_LABEL[b.type]}</b>
                  <span>
                    <button
                      className="icon-button"
                      aria-label="Move up"
                      onClick={() => move(i, -1)}
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Move down"
                      onClick={() => move(i, 1)}
                    >
                      <ChevronDown size={14} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Remove block"
                      onClick={() =>
                        setBlocks((bs) => bs.filter((x) => x.id !== b.id))
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </span>
                </div>
                {b.type === "columns" ? (
                  <div className="columns-edit">
                    {(
                      [
                        ["text", "url", "Left column"],
                        ["text2", "url2", "Right column"],
                      ] as const
                    ).map(([tk, uk, label]) => (
                      <div key={tk}>
                        <textarea
                          rows={3}
                          value={b[tk] || ""}
                          aria-label={label}
                          placeholder={`${label}: title on the first line, then the copy`}
                          onChange={(e) => set(b.id, { [tk]: e.target.value })}
                        />
                        <LinkPicker
                          label={`${label} link`}
                          value={b[uk] || ""}
                          links={links}
                          optional
                          onChange={(u) => set(b.id, { [uk]: u })}
                        />
                      </div>
                    ))}
                  </div>
                ) : b.type === "text" || b.type === "bullets" ? (
                  <textarea
                    rows={b.type === "bullets" ? 4 : 3}
                    value={b.text}
                    aria-label={b.type === "bullets" ? "Bullet points" : "Text"}
                    placeholder={
                      b.type === "bullets" ? "One point per line" : ""
                    }
                    onChange={(e) => set(b.id, { text: e.target.value })}
                  />
                ) : b.type !== "divider" ? (
                  <input
                    value={b.text}
                    aria-label={
                      b.type === "image"
                        ? "Alt text"
                        : b.type === "button"
                          ? "Button text"
                          : "Heading"
                    }
                    placeholder={
                      b.type === "image" ? "Alt text (describe the image)" : ""
                    }
                    onChange={(e) => set(b.id, { text: e.target.value })}
                  />
                ) : null}
                {b.type === "button" && (
                  <LinkPicker
                    label="Link address"
                    value={b.url}
                    links={links}
                    onChange={(u) => set(b.id, { url: u })}
                  />
                )}
                {b.type === "image" && (
                  <input
                    value={b.url}
                    aria-label="Image address"
                    placeholder="https://"
                    onChange={(e) => set(b.id, { url: e.target.value })}
                  />
                )}
              </div>
            ))}
            <div className="button-row">
              {(
                [
                  "heading",
                  "text",
                  "bullets",
                  "columns",
                  "button",
                  "image",
                  "divider",
                ] as const
              ).map((t) => (
                <Button
                  key={t}
                  onClick={() =>
                    setBlocks((bs) => [
                      ...bs,
                      {
                        id: newId(),
                        type: t,
                        text: "",
                        url: t === "button" ? pageFor("home") : "",
                        ...(t === "columns" ? { text2: "", url2: "" } : {}),
                      },
                    ])
                  }
                >
                  <Plus size={14} /> {BLOCK_LABEL[t]}
                </Button>
              ))}
            </div>
            <h3 className="builder-h">Checks</h3>
            <ul className="checks">
              {checks.map((c, i) => (
                <li key={i} className={c.ok ? "ok" : "todo"}>
                  {c.ok ? "✓" : "!"} {c.text}
                </li>
              ))}
            </ul>
            <ErrorBox error={error} />
            <div className="button-row">
              <Button primary disabled={busy} onClick={() => save(false)}>
                <Save size={15} /> Save as draft
              </Button>
              <Button disabled={busy} onClick={() => save(true)}>
                <Sparkles size={15} /> Write with AI
              </Button>
            </div>
          </div>
          <div>
            {proposal && (
              <p className="refine-banner">
                Preview of the AI proposal. Apply or discard it on the left.
              </p>
            )}
            <EmailPreview
              subject={proposal ? proposal.subject : subject}
              preheader={proposal ? proposal.preheader : preheader}
              html={proposal ? emailHtml(proposal.blocks, brand, kit) : html}
              from={brand}
            />
          </div>
        </div>
      </Panel>
    </div>
  );
}

/* ------------------------------- Unity: audience builder, profile ------------------------------- */

type Cond = { field: string; operator: string; value: string };
const OP_LABEL: Record<string, string> = {
  equals: "is",
  not_equals: "is not",
  contains: "contains",
  starts_with: "starts with",
  is_present: "has a value",
  is_missing: "is empty",
  gt: ">",
  gte: "≥",
  lt: "<",
  lte: "≤",
  before: "before",
  after: "after",
  in: "is one of",
};

export function AudienceBuilder({
  source,
  report,
  notify,
}: {
  source: Source;
  report: Report | null;
  notify: (m: string) => void;
}) {
  const client = useClientBrand();
  // Client-specific starting points; the AI maps them to this source's fields and reports any
  // field it does not have.
  const audienceIdeas =
    client.sector === "dental_health"
      ? [
          "Prospects in São Paulo with an email address and marketing consent",
          "Members whose plan started in the last 30 days",
          "People who visited dental plan pages but have not enrolled",
        ]
      : client.sector === "liquor_retail"
        ? [
            "Customers aged 18 or over with email consent in New South Wales",
            "Age-verified customers who ordered in the last 90 days",
            "Customers with email consent who have not purchased in 12 months",
          ]
        : client.displayName
          ? [
              "People with an email address and marketing consent",
              ...(client.industry && client.industry !== "general"
                ? industryProfile(client.industry)
                    .samples.audiences.slice(0, 2)
                    .map((a) => named(a, client.displayName!))
                : []),
            ]
          : [];
  const [match, setMatch] = useState<"all" | "any">("all"),
    [conds, setConds] = useState<Cond[]>([]),
    [fields, setFields] = useState<Record<string, string>>({}),
    [operators, setOperators] = useState<string[]>([]),
    [preview, setPreview] = useState<{ count: number; basis: string } | null>(
      null,
    ),
    [problem, setProblem] = useState(""),
    [request, setRequest] = useState(""),
    [name, setName] = useState("New audience"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null);
  const toDef = (cs: Cond[]) => ({
    match,
    conditions: cs.map((c) => ({
      field: c.field,
      operator: c.operator,
      ...(["is_present", "is_missing"].includes(c.operator)
        ? {}
        : c.operator === "in"
          ? {
              value: c.value
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean),
            }
          : ["gt", "gte", "lt", "lte"].includes(c.operator) &&
              c.value !== "" &&
              !Number.isNaN(Number(c.value))
            ? { value: Number(c.value) }
            : { value: c.value }),
    })),
  });
  const timer = useRef<number | null>(null);
  const check = (cs: Cond[], body?: Record<string, unknown>) => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      async () => {
        try {
          const r = await api(
            "/sources/" + source.id + "/audience/validate",
            body || { definition: toDef(cs) },
          );
          setFields(r.fields || {});
          setOperators(r.operators || []);
          if (r.ok) {
            setPreview(r.preview);
            setProblem(r.previewNote || "");
            if (body?.request && r.definition) {
              setMatch(r.definition.match);
              setConds(
                r.definition.conditions.map((c: any) => ({
                  field: c.field,
                  operator: c.operator,
                  value: Array.isArray(c.value)
                    ? c.value.join(", ")
                    : c.value == null
                      ? ""
                      : String(c.value),
                })),
              );
              notify("AI built the conditions. Check them before saving.");
            }
          } else {
            setPreview(null);
            setProblem(r.error || "");
          }
        } catch (e) {
          setError(e);
        }
      },
      body ? 0 : 350,
    );
  };
  useEffect(() => check(conds), [conds, match]);
  const fieldNames = Object.keys(fields).sort();
  const opsFor = (f: string) =>
    operators.filter((o) =>
      ["gt", "gte", "lt", "lte"].includes(o)
        ? fields[f] === "number"
        : ["before", "after"].includes(o)
          ? fields[f] === "date"
          : true,
    );
  const save = async () => {
    if (!report)
      return setError(
        Error("Load data first: a draft is linked to an assessment."),
      );
    setBusy(true);
    setError(null);
    try {
      const r = await api("/sources/" + source.id + "/drafts", {
        draftType: "segment_definition",
        reportId: report.id,
        title: name,
        useAI: false,
      });
      await api(
        "/drafts/" + r.id,
        {
          content: {
            request: request || name,
            definition: JSON.stringify(toDef(conds)),
            destination: "",
            notes: preview
              ? `Preview: ${preview.count} people in the local snapshot.`
              : "",
          },
          version: 1,
          note: "Saved from Audience Builder",
        },
        "PATCH",
      );
      notify("Audience saved as a draft. Find it under Follow-up → Drafts.");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel
      title="Audience Builder"
      subtitle="Describe who you want, see how many people match in this snapshot, and save it as a draft for review. Nothing is created in Unity."
    >
      <div className="ai-line">
        <input
          value={request}
          aria-label="Describe the audience"
          placeholder="Describe it in words, e.g. people in the US with an email address"
          onChange={(e) => setRequest(e.target.value)}
        />
        <Button
          disabled={!request.trim()}
          onClick={() => check(conds, { request })}
        >
          <Sparkles size={15} /> Build with AI
        </Button>
      </div>
      {audienceIdeas.length > 0 && (
        <div
          className="refine-chips"
          aria-label="Audience ideas for this client"
        >
          {audienceIdeas.map((q) => (
            <button
              key={q}
              type="button"
              className="chip"
              onClick={() => {
                setRequest(q);
                check(conds, { request: q });
              }}
            >
              {q}
            </button>
          ))}
        </div>
      )}
      <div className="cond-head">
        People who match
        <select
          value={match}
          aria-label="Match"
          onChange={(e) => setMatch(e.target.value as "all" | "any")}
        >
          <option value="all">all</option>
          <option value="any">any</option>
        </select>
        of these conditions:
      </div>
      {conds.map((c, i) => (
        <div className="cond-row" key={i}>
          <select
            aria-label="Field"
            value={c.field}
            onChange={(e) =>
              setConds(
                conds.map((x, j) =>
                  j === i ? { ...x, field: e.target.value } : x,
                ),
              )
            }
          >
            {fieldNames.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <select
            aria-label="Operator"
            value={c.operator}
            onChange={(e) =>
              setConds(
                conds.map((x, j) =>
                  j === i ? { ...x, operator: e.target.value } : x,
                ),
              )
            }
          >
            {opsFor(c.field).map((o) => (
              <option key={o} value={o}>
                {OP_LABEL[o] || o}
              </option>
            ))}
          </select>
          {!["is_present", "is_missing"].includes(c.operator) && (
            <input
              aria-label="Value"
              value={c.value}
              placeholder={c.operator === "in" ? "a, b, c" : "value"}
              onChange={(e) =>
                setConds(
                  conds.map((x, j) =>
                    j === i ? { ...x, value: e.target.value } : x,
                  ),
                )
              }
            />
          )}
          <button
            className="icon-button"
            aria-label="Remove condition"
            onClick={() => setConds(conds.filter((_, j) => j !== i))}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
      <Button
        disabled={!fieldNames.length}
        onClick={() =>
          setConds([
            ...conds,
            {
              field: fieldNames.includes("country")
                ? "country"
                : fieldNames[0]!,
              operator: "equals",
              value: "",
            },
          ])
        }
      >
        <Plus size={14} /> Add condition
      </Button>
      <div className="audience-result">
        <div>
          <span className="kpi-label">People who match</span>
          <strong>{preview ? preview.count.toLocaleString("en") : "—"}</strong>
          {preview && <small className="muted">{preview.basis}</small>}
          {problem && !preview && (
            <small className="warn-chip">{problem}</small>
          )}
        </div>
        <div className="save-line">
          <Field label="Audience name">
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Button
            primary
            disabled={busy || !conds.length || !preview}
            onClick={save}
          >
            <Save size={15} /> Save as draft
          </Button>
        </div>
      </div>
      <ErrorBox error={error} />
      <ActivationPanel
        source={source}
        report={report}
        definition={toDef(conds)}
        name={name}
        ready={!!preview && conds.length > 0}
        notify={notify}
      />
    </Panel>
  );
}

export function ProfileLookup({ source }: { source: Source }) {
  const [q, setQ] = useState(""),
    [result, setResult] = useState<any>(undefined),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null);
  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      setResult(await api("/sources/" + source.id + "/profile", { query: q }));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  const p = result?.profile;
  return (
    <Panel
      title="Customer profile"
      subtitle="One person across every linked source record: merged fields, consent and audiences. Each lookup is recorded in the audit log."
    >
      <form
        className="ai-line"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <input
          value={q}
          aria-label="Find a person"
          placeholder="Master ID, source record ID, email or phone (exact)"
          onChange={(e) => setQ(e.target.value)}
        />
        <Button primary disabled={busy || q.trim().length < 2}>
          <Search size={15} /> Find
        </Button>
      </form>
      <ErrorBox error={error} />
      {result && !result.found && (
        <p className="muted">No profile matches that exactly.</p>
      )}
      {p && (
        <div className="profile">
          <div className="profile-head">
            <div className="avatar">
              {(p.fields.firstName || p.fields.email || "?")
                .slice(0, 1)
                .toUpperCase()}
            </div>
            <div>
              <h3>
                {[p.fields.firstName, p.fields.lastName]
                  .filter(Boolean)
                  .join(" ") ||
                  p.fields.email ||
                  p.masterId}
              </h3>
              <span className="muted">
                {p.masterId
                  ? `Master ID ${p.masterId}`
                  : "Not linked to a master profile"}{" "}
                · {p.records.length} source record(s)
              </span>
            </div>
          </div>
          <div className="profile-grid">
            <section>
              <h4>Merged fields (latest value)</h4>
              <dl className="fields">
                {Object.entries(p.fields).map(([k, v]) => (
                  <React.Fragment key={k}>
                    <dt>{k}</dt>
                    <dd>{String(v)}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </section>
            <section>
              <h4>Consent</h4>
              {p.consents.length ? (
                <ul className="related">
                  {p.consents.map((c: any, i: number) => (
                    <li key={i}>
                      <span
                        className={
                          "pill " + (c.status === "granted" ? "ok" : "bad")
                        }
                      >
                        {c.status}
                      </span>{" "}
                      {c.channel} · {c.purpose}
                      {c.expiresAt && (
                        <span className="muted"> · expires {c.expiresAt}</span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">No consent records.</p>
              )}
              <h4>Audiences</h4>
              {p.audiences.length ? (
                <ul className="related">
                  {p.audiences.map((a: any, i: number) => (
                    <li key={i}>
                      <span className={"pill " + (a.ready ? "ok" : "bad")}>
                        {a.ready ? "ready" : "blocked"}
                      </span>{" "}
                      <b>{a.name}</b>
                      {a.destination && (
                        <span className="muted"> → {a.destination}</span>
                      )}
                      {!a.ready && a.blockers.length > 0 && (
                        <span className="muted">
                          {" "}
                          ({a.blockers.join(", ")})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">In no audience.</p>
              )}
            </section>
          </div>
          <details className="chart-table">
            <summary>Source records ({p.records.length})</summary>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Record</th>
                    <th>System</th>
                    <th>Updated</th>
                    <th>Fields</th>
                  </tr>
                </thead>
                <tbody>
                  {p.records.map((r: any) => (
                    <tr key={r.id}>
                      <td>{r.id}</td>
                      <td>{r.sourceSystem || "—"}</td>
                      <td>
                        {r.updatedAt ? String(r.updatedAt).slice(0, 10) : "—"}
                      </td>
                      <td className="muted">
                        {Object.entries(r.fields)
                          .filter(
                            ([k]) => !["sourceSystem", "updatedAt"].includes(k),
                          )
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(" · ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}
    </Panel>
  );
}

/* ------------------------------- builder tab per app ------------------------------- */

export const BUILDER_LABEL: Record<string, string> = {
  eloqua: "Email Builder",
  unity: "Audience Builder",
  infinity: "Journey Flow",
};

export function BuilderPage({
  app,
  studio,
  source,
  report,
  notify,
  onOpen,
  onAsk,
}: {
  app: string;
  studio: Studio | null;
  source: Source;
  report: Report | null;
  notify: (m: string) => void;
  onOpen: (key: string) => void;
  onAsk?: (q: string) => void;
}) {
  const [view, setView] = useState("builder");
  const client = useClientBrand();
  const who = client.displayName ? ` for ${client.displayName}` : "";
  const subTabs = (label: string, tabs: [string, string][]) => (
    <div className="sub-tabs" role="group" aria-label={label}>
      {tabs.map(([id, text]) => (
        <button
          key={id}
          className={view === id ? "active" : ""}
          aria-pressed={view === id}
          onClick={() => setView(id)}
        >
          {text}
        </button>
      ))}
    </div>
  );
  if (app === "eloqua")
    return (
      <>
        {subTabs("Email tools", [
          ["builder", "Email Builder"],
          ["program", "Nurture Program Builder"],
        ])}
        {view === "program" ? (
          <NurtureBuilder source={source} report={report} notify={notify} />
        ) : (
          <EmailBuilder source={source} report={report} notify={notify} />
        )}
      </>
    );
  if (app === "unity")
    return (
      <>
        <div className="sub-tabs" role="group" aria-label="Audience tools">
          {[
            ["builder", "Audience builder"],
            ["profile", "Customer profile"],
            ["identity", "Identity flow"],
          ].map(([id, label]) => (
            <button
              key={id}
              className={view === id ? "active" : ""}
              aria-pressed={view === id}
              onClick={() => setView(id!)}
            >
              {label}
            </button>
          ))}
        </div>
        {view === "builder" && (
          <AudienceBuilder source={source} report={report} notify={notify} />
        )}
        {view === "profile" && <ProfileLookup source={source} />}
        {view === "identity" && <StudioFlows studio={studio} />}
      </>
    );
  if (view === "whatif")
    return (
      <>
        {subTabs("Journey tools", [
          ["builder", "Journey flow"],
          ["whatif", "Journey What-If"],
        ])}
        <JourneyWhatIf source={source} report={report} />
      </>
    );
  return (
    <>
      {subTabs("Journey tools", [
        ["builder", "Journey flow"],
        ["whatif", "Journey What-If"],
      ])}
      {onAsk && (
        <Panel
          title="Improve this journey with AI"
          subtitle={`Answers use this snapshot's measured journeys and the client's website facts and marketing rules${who}. Suggestions are proposals; nothing changes in Infinity.`}
        >
          <div className="refine-chips">
            {[
              `Where do visitors drop off most in the journey, and what should we change first${who}?`,
              `Which landing pages lose the most visitors on arrival, and what would improve them${who}?`,
              `Which tracking gaps make this journey analysis unreliable, and how do we fix them?`,
            ].map((q) => (
              <button
                key={q}
                type="button"
                className="chip"
                onClick={() => onAsk(q)}
              >
                <Sparkles size={12} /> {q}
              </button>
            ))}
          </div>
        </Panel>
      )}
      <StudioFlows studio={studio} />
      {studio && (
        <Panel
          title="Pages to look at first"
          subtitle="Highest single-page (bounce) rate among pages with enough entries. Click a page for its deep dive."
        >
          <ul className="related">
            {studio.entities
              .filter(
                (e) =>
                  e.group === "pages" &&
                  (e.sample.bounceRate ?? 0) >= MIN_SAMPLE &&
                  e.values.bounceRate != null,
              )
              .sort((a, b) => b.values.bounceRate! - a.values.bounceRate!)
              .slice(0, 6)
              .map((e) => (
                <li key={e.key}>
                  <button className="link-button" onClick={() => onOpen(e.key)}>
                    {e.label}
                  </button>{" "}
                  <span className="muted">
                    · bounce {fmtValue(e.values.bounceRate, "percent")} · exit{" "}
                    {fmtValue(e.values.exitRate, "percent")} · avg time{" "}
                    {fmtValue(e.values.avgTime, "seconds")}
                  </span>
                </li>
              ))}
          </ul>
        </Panel>
      )}
    </>
  );
}

export function StudioFlows({ studio }: { studio: Studio | null }) {
  if (!studio) return null;
  if (!studio.flows.length)
    return (
      <Empty title="No flow in this data yet">
        Upload event data (Infinity) or profiles with master IDs and audiences
        (Unity) to draw the flow.
      </Empty>
    );
  return (
    <>
      {studio.flows.map((f) => (
        <Panel key={f.id} title={f.title} subtitle={f.about}>
          <FlowDiagram flow={f.flow} title={f.title} />
        </Panel>
      ))}
    </>
  );
}

/** The studio part of a tab: loads the studio data and shows the right screen. */
export function StudioTab({
  view,
  source,
  report,
  periodStart,
  periodEnd,
  selected,
  onSelect,
  onAsk,
  notify,
}: {
  view: "analyze" | "compare" | "builder";
  source: Source;
  report: Report | null;
  periodStart?: string;
  periodEnd?: string;
  selected: string;
  onSelect: (key: string) => void;
  onAsk?: (q: string) => void;
  notify: (m: string) => void;
}) {
  const { studio, error } = useStudio(source, report, periodStart, periodEnd);
  if (error) return <ErrorBox error={error} />;
  if (!studio && view !== "builder")
    return (
      <div className="loading" role="status">
        Loading…
      </div>
    );
  if (view === "builder")
    return (
      <BuilderPage
        app={source.app}
        studio={studio}
        source={source}
        report={report}
        notify={notify}
        onOpen={onSelect}
        onAsk={onAsk}
      />
    );
  if (view === "compare")
    return <StudioCompare studio={studio!} onOpen={onSelect} />;
  return (
    <DeepDive
      studio={studio!}
      selected={selected}
      onSelect={onSelect}
      onAsk={onAsk}
    />
  );
}

// AI Simulator: a guided planner per app (Eloqua pipeline, Unity reach, Infinity conversion).
// Four steps: goal → measured starting point → changes → plan with three cases, what moves the
// result most, the steps to take in the Oracle app, and (where it applies) the A/B test size.
import React, { useEffect, useMemo, useState } from "react";
import { Check, Save, Target } from "lucide-react";
import type { Report, Source } from "../shared/catalog";
import {
  PLANS,
  testSizePerArm,
  upliftFor,
  type PlanApp,
  type PlanRow,
  type PlanUnit,
} from "../shared/planner";
import { api } from "./api";
import { Button, ErrorBox, Panel } from "./ui";

const CASES = [
  { id: "cautious", label: "Cautious", factor: 0.5 },
  { id: "expected", label: "Expected", factor: 1 },
  { id: "ambitious", label: "Ambitious", factor: 1.5 },
] as const;
const APP_NAME: Record<PlanApp, string> = {
  eloqua: "Eloqua",
  unity: "Unity",
  infinity: "Infinity",
};

function show(v: number | null | undefined, unit: PlanUnit, currency?: string) {
  if (v == null || !Number.isFinite(v)) return "—";
  if (unit === "percent") return `${(Math.round(v * 10) / 10).toLocaleString("en")}%`;
  if (unit === "money" && currency && /^[A-Z]{3}$/.test(currency))
    return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(v);
  return Math.round(v).toLocaleString("en");
}
const gain = (r?: PlanRow) => (r && r.now != null && r.plan != null ? r.plan - r.now : null);

export function Planner({
  report,
  source,
  canWrite,
  onSaved,
}: {
  report: Report;
  source: Source;
  canWrite: boolean;
  onSaved: () => void;
}) {
  const app = report.app as PlanApp;
  const spec = PLANS[app];
  const [scope, setScope] = useState(""),
    [base, setBase] = useState<Report>(report),
    [goal, setGoal] = useState(spec.goals[0]!.id),
    [inputs, setInputs] = useState<Record<string, string>>({}),
    [levers, setLevers] = useState<Record<string, string>>({}),
    [target, setTarget] = useState(""),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(""),
    [error, setError] = useState<unknown>(null);
  const currency = report.currency || "";
  const metric = (id?: string) => {
    if (!id) return "";
    const m = base.metrics.find((x) => x.id === id);
    const alt: Record<string, string> = {
      report_sessions: "event_sessions",
      report_conversion_rate: "event_conversion_rate",
    };
    const v =
      m?.value ?? (alt[id] ? base.metrics.find((x) => x.id === alt[id])?.value : null);
    return v == null || v === "" ? "" : String(Math.round(Number(v) * 100) / 100);
  };
  // Prefill measured numbers; keep what the user typed for their own numbers.
  useEffect(() => {
    const days =
      report.period?.start && report.period?.end
        ? String(
            Math.max(1, Math.round((Date.parse(report.period.end) - Date.parse(report.period.start)) / 86_400_000) + 1),
          )
        : "";
    setInputs((prev) => {
      const out: Record<string, string> = {};
      for (const f of spec.inputs)
        out[f.key] = f.metric ? metric(f.metric) || prev[f.key] || "" : prev[f.key] || (f.key === "days" ? days : "");
      return out;
    });
  }, [base.id]);
  // A goal switches on its levers at the expected change.
  useEffect(() => {
    const g = spec.goals.find((x) => x.id === goal)!;
    setLevers(Object.fromEntries(g.levers.map((id) => [id, String(spec.levers.find((l) => l.id === id)!.expected)])));
  }, [goal]);

  const num = (s: string | undefined) => (s == null || s.trim() === "" ? null : Number(s));
  const baseNums = useMemo(
    () => Object.fromEntries(spec.inputs.map((f) => [f.key, num(inputs[f.key])])),
    [inputs],
  );
  const chosen = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(levers)
          .map(([k, v]) => [k, num(v)] as const)
          .filter(([, v]) => v != null && Number.isFinite(v)),
      ) as Record<string, number>,
    [levers],
  );
  const missing = spec.inputs.filter((f) => !f.optional && f.unit !== "days" && baseNums[f.key] == null);
  const cases = CASES.map((c) => ({ ...c, rows: spec.compute(baseNums, upliftFor(spec, chosen, c.factor)) }));
  const expected = cases[1]!.rows;
  const head = expected.find((r) => r.key === spec.headline);
  const impact = spec.levers
    .filter((l) => chosen[l.id] != null)
    .map((l) => ({
      l,
      gain: gain(spec.compute(baseNums, upliftFor(spec, { [l.id]: chosen[l.id]! })).find((r) => r.key === spec.headline)) || 0,
    }))
    .sort((a, b) => b.gain - a.gain);
  const maxGain = Math.max(1, ...impact.map((x) => Math.abs(x.gain)));
  const targetNum = num(target);
  const targetRow = expected.find((r) => r.key === spec.targetRow);

  // A/B test size for the rate the plan changes most directly.
  const test = (() => {
    if (app === "eloqua" && chosen.subject != null && baseNums.clickRate) {
      const to = Math.min(99, baseNums.clickRate * (1 + chosen.subject / 100));
      const n = testSizePerArm(baseNums.clickRate, to);
      return n && { what: `click rate ${show(baseNums.clickRate, "percent")} → ${show(to, "percent")}`, n, unit: "delivered emails", per: baseNums.delivered ? `${Math.round(((2 * n) / baseNums.delivered) * 100)}% of one send like this` : "" };
    }
    if (app === "infinity" && baseNums.conversionRate) {
      const to = expected.find((r) => r.key === "rate")?.plan;
      const n = to ? testSizePerArm(baseNums.conversionRate, to) : null;
      const perDay = baseNums.sessions && baseNums.days ? baseNums.sessions / baseNums.days : null;
      return n && { what: `conversion rate ${show(baseNums.conversionRate, "percent")} → ${show(to, "percent")}`, n, unit: "sessions", per: perDay ? `about ${Math.ceil((2 * n) / perDay)} days at the current traffic` : "" };
    }
    return null;
  })();

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const body: Record<string, string | number> = { mode: "plan" };
      for (const f of spec.inputs) if (inputs[f.key]?.trim()) body["base_" + f.key] = inputs[f.key]!.trim();
      for (const [k, v] of Object.entries(chosen)) body["lever_" + k] = v;
      await api("/reports/" + base.id + "/scenarios", body);
      setSaved(`Saved the expected plan (${spec.title.toLowerCase()}). Find it under Saved scenarios below.`);
      onSaved();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  const cands = report.candidates?.analyze || [];
  return (
    <section className="planner" data-testid="planner" aria-label={spec.title}>
      <Panel title={`AI Simulator · ${spec.title}`} subtitle={spec.purpose}>
        <div className="planner-about">
          <div>
            <strong>Use it when</strong>
            <ul>
              {spec.when.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
          <p className="muted">{spec.example}</p>
        </div>
      </Panel>

      <div className="planner-steps">
        <Panel title="1. What do you want to achieve?">
          <div className="planner-goals" role="radiogroup" aria-label="Goal">
            {spec.goals.map((g) => (
              <button
                key={g.id}
                type="button"
                role="radio"
                aria-checked={goal === g.id}
                className={"planner-goal" + (goal === g.id ? " active" : "")}
                onClick={() => setGoal(g.id)}
              >
                <strong>{g.label}</strong>
                <small>{g.hint}</small>
              </button>
            ))}
          </div>
        </Panel>

        <Panel
          title="2. Starting point"
          subtitle="Measured numbers come from this snapshot. Change any of them to plan for a different campaign."
        >
          {app === "unity" && (
            <div className="form-row">
              <label className="field">
                <span>Audience</span>
                <select
                  aria-label="Audience to plan"
                  value={scope}
                  onChange={async (e) => {
                    setScope(e.target.value);
                    if (!e.target.value) return setBase(report);
                    try {
                      setBase(
                        await api<Report>("/sources/" + source.id + "/reports", {
                          datasetId: report.datasetId,
                          periodStart: report.period?.start || undefined,
                          periodEnd: report.period?.end || undefined,
                          selectedIds: [e.target.value],
                        }),
                      );
                    } catch (err) {
                      setError(err);
                    }
                  }}
                >
                  <option value="">Choose an audience…</option>
                  {cands.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <small>Readiness is measured per audience: pick one to load its numbers.</small>
              </label>
            </div>
          )}
          <div className="planner-inputs">
            {spec.inputs.map((f) => {
              const measured = !!f.metric && metric(f.metric) !== "" && metric(f.metric) === inputs[f.key];
              return (
                <label className="field" key={f.key}>
                  <span>
                    {f.label}
                    {f.unit === "money" && currency ? ` (${currency})` : ""}
                  </span>
                  <input
                    type="number"
                    step="any"
                    min={0}
                    aria-label={`Plan: ${f.label}`}
                    value={inputs[f.key] || ""}
                    placeholder={f.optional ? "optional" : ""}
                    onChange={(e) => setInputs((p) => ({ ...p, [f.key]: e.target.value }))}
                  />
                  <small>
                    <span className={measured ? "tag-measured" : "tag-own"}>
                      {measured ? "Measured" : f.metric ? "Not measured: your number" : "Your number"}
                    </span>{" "}
                    {f.help}
                  </small>
                </label>
              );
            })}
          </div>
        </Panel>

        <Panel
          title="3. Choose the changes"
          subtitle={
            app === "unity"
              ? "Tick a fix and say what share of the blocked people it can unblock."
              : "Tick a change and say how much it lifts its rate (relative %). The goal pre-selects typical changes."
          }
        >
          <div className="planner-levers">
            {spec.levers.map((l) => {
              const on = levers[l.id] != null;
              return (
                <div className={"planner-lever" + (on ? " on" : "")} key={l.id}>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={(e) =>
                        setLevers((p) => {
                          const n = { ...p };
                          if (e.target.checked) n[l.id] = String(l.expected);
                          else delete n[l.id];
                          return n;
                        })
                      }
                    />
                    <span>
                      <strong>{l.label}</strong>
                      <small className="muted"> {l.help}</small>
                    </span>
                  </label>
                  {on && (
                    <span className="planner-lever-value">
                      {app === "unity" ? "" : "+"}
                      <input
                        type="number"
                        step="any"
                        aria-label={`Change: ${l.label}`}
                        value={levers[l.id]}
                        onChange={(e) => setLevers((p) => ({ ...p, [l.id]: e.target.value }))}
                      />
                      %
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel title="4. Your plan" subtitle="Three cases: half, the full and one and a half times the changes you entered.">
          {missing.length ? (
            <p className="notice">
              {app === "unity" && !scope ? "Choose an audience in step 2. " : ""}
              Enter {missing.map((m) => m.label.toLowerCase()).join(", ")} in step 2 to see the plan.
            </p>
          ) : (
            <>
              {head && (
                <p className="planner-headline" data-testid="planner-headline">
                  <Target size={16} aria-hidden /> Expected: {head.label.toLowerCase()} from{" "}
                  <b>{show(head.now, head.unit, currency)}</b> to <b>{show(head.plan, head.unit, currency)}</b>
                  {gain(head) ? ` (${(gain(head) || 0) > 0 ? "+" : ""}${show(gain(head), head.unit, currency)})` : ""}.
                </p>
              )}
              <div className="table-scroll">
                <table className="planner-table">
                  <thead>
                    <tr>
                      <th scope="col">Measure</th>
                      <th scope="col">Now</th>
                      {cases.map((c) => (
                        <th scope="col" key={c.id}>
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {expected.map((r, i) => (
                      <tr key={r.key} className={r.key === spec.headline ? "headline" : ""}>
                        <th scope="row">{r.label}</th>
                        <td>{show(r.now, r.unit, currency)}</td>
                        {cases.map((c) => (
                          <td key={c.id}>{show(c.rows[i]?.plan, r.unit, currency)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <label className="field planner-target">
                <span>{spec.targetLabel}</span>
                <input type="number" min={0} step="any" aria-label={spec.targetLabel} value={target} onChange={(e) => setTarget(e.target.value)} />
                {targetNum != null && targetRow?.plan != null && (
                  <small>
                    {targetRow.plan >= targetNum
                      ? `The expected plan reaches the target (${show(targetRow.plan, targetRow.unit)} of ${show(targetNum, targetRow.unit)}).`
                      : `The expected plan gets to ${show(targetRow.plan, targetRow.unit)} of ${show(targetNum, targetRow.unit)} (${Math.round((targetRow.plan / targetNum) * 100)}%). Add a change, raise one, or plan a second send.`}
                  </small>
                )}
              </label>

              {impact.length > 0 && (
                <div className="planner-impact">
                  <h3>What moves the result most</h3>
                  {impact.map(({ l, gain: g }) => (
                    <div className="impact-row" key={l.id}>
                      <span>{l.label}</span>
                      <span className="impact-bar">
                        <span style={{ width: `${Math.max(2, (Math.abs(g) / maxGain) * 100)}%` }} />
                      </span>
                      <b>
                        {g > 0 ? "+" : ""}
                        {show(g, head?.unit || "count", currency)}
                      </b>
                    </div>
                  ))}
                </div>
              )}

              <div className="planner-actions">
                <h3>How to make it happen in {APP_NAME[app]}</h3>
                {impact.length ? (
                  <ol>
                    {impact.map(({ l }) => (
                      <li key={l.id}>
                        <strong>{l.label}:</strong> {l.action}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="muted">
                    {app === "unity"
                      ? "No fixes chosen: this is who you can reach today. Tick a fix in step 3 to see how many more people it adds."
                      : "Tick a change in step 3 to see its effect and the steps to take."}
                  </p>
                )}
                {app === "unity" && (
                  <p className="muted">
                    Next: build the audience in Builder → Audience Builder and save it as an activation plan draft.
                  </p>
                )}
                {app === "eloqua" && (
                  <p className="muted">Next: Builder → Nurture program drafts the emails for the nurture change.</p>
                )}
              </div>

              {test && (
                <div className="planner-test notice">
                  <strong>Test plan:</strong> to prove the {test.what} with an A/B test, each version needs about{" "}
                  <b>{test.n.toLocaleString("en")}</b> {test.unit}
                  {test.per ? ` (${test.per})` : ""}. 5% significance, 80% power.
                </div>
              )}

              <div className="button-row">
                <Button primary busy={busy} disabled={!canWrite} onClick={save}>
                  <Save size={15} /> Save this plan
                </Button>
                {saved && (
                  <span className="muted">
                    <Check size={14} aria-hidden /> {saved}
                  </span>
                )}
              </div>
              <p className="muted small">
                Planning numbers from your snapshot and your assumptions. Not a forecast, and nothing changes in Oracle {APP_NAME[app]}.
              </p>
            </>
          )}
          <ErrorBox error={error} />
        </Panel>
      </div>
    </section>
  );
}

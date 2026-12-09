// Advanced builders: Eloqua nurture programs, Unity activation plans and Infinity journey what-if.
// The server computes every number from the snapshot; projections are labelled and show the
// measured rate behind each step. AI proposes structure and wording, which people review.
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  CheckCircle2,
  Clock,
  GitBranch,
  LogOut,
  Mail,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Users,
  Wand2,
} from "lucide-react";
import { api } from "./api";
import { Button, ErrorBox, Field, Panel } from "./ui";
import type { Report, Source, Flow } from "../shared/catalog";
import { useClientBrand } from "./Brand";
import { readProductBlock, shortDate } from "../shared/products";
import {
  EmailPreview,
  FlowDiagram,
  emailHtml,
  useEmailKit,
  type EmailKit,
} from "./Studio";

const fmt = (n: number | null | undefined) =>
  n === null || n === undefined ? "n/a" : n.toLocaleString();
const fmtPct = (n: number | null | undefined) =>
  n === null || n === undefined ? "n/a" : `${n}%`;

function Kpi({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="adv-kpi" title={hint}>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}

/** Client email kit for programs. Endeavour Group programs speak as the group (its corporate kit). */
function useKit(): EmailKit {
  const client = useClientBrand();
  return useEmailKit(
    client.template === "endeavour-group" ? "endeavour-group" : undefined,
  );
}

/* ================================ Eloqua: nurture program builder ================================ */

type StepType = "entry" | "email" | "wait" | "decision" | "exit";
interface PBlock {
  type: "heading" | "text" | "button" | "products";
  text: string;
  url: string;
  /** Plan or product cards copied from the official website. */
  text2?: string;
}
interface PStep {
  id: string;
  type: StepType;
  title: string;
  next?: string;
  yes?: string;
  no?: string;
  waitDays?: number;
  condition?: "opened" | "clicked" | "submitted_form";
  email?: { subject: string; preheader: string; blocks: PBlock[] };
}
interface Program {
  name: string;
  goal: string;
  audience: string;
  steps: PStep[];
}
const STEP_ICON: Record<StepType, React.ElementType> = {
  entry: Users,
  email: Mail,
  wait: Clock,
  decision: GitBranch,
  exit: LogOut,
};
const CONDITION_LABEL = {
  opened: "Opened the last email",
  clicked: "Clicked the last email",
  submitted_form: "Submitted a form",
};

/** Short labels so the flow diagram stays readable with many steps. */
const shortLabel = (s: PStep) => {
  const cut = (t: string, n = 16) =>
    t.length > n ? t.slice(0, n - 1) + "…" : t;
  if (s.type === "entry") return "Entry";
  if (s.type === "exit") return cut(s.title, 18);
  if (s.type === "wait") return `Wait ${s.waitDays}d`;
  if (s.type === "decision")
    return s.condition === "opened"
      ? "Opened?"
      : s.condition === "clicked"
        ? "Clicked?"
        : "Form sent?";
  return cut(s.title);
};

/** The program as a flow diagram whose bands follow the projected contacts. */
function programFlow(program: Program, projection: any): Flow {
  const byId = new Map(program.steps.map((s) => [s.id, s]));
  const depth = new Map<string, number>();
  const entry = program.steps.find((s) => s.type === "entry");
  const queue = entry ? [entry.id] : [];
  if (entry) depth.set(entry.id, 0);
  while (queue.length) {
    const id = queue.shift()!;
    const s = byId.get(id)!;
    for (const n of [s.next, s.yes, s.no].filter(Boolean) as string[])
      if (!depth.has(n) || depth.get(n)! < depth.get(id)! + 1) {
        depth.set(n, depth.get(id)! + 1);
        queue.push(n);
      }
  }
  const reach = new Map<string, any>(
    (projection?.steps || []).map((p: any) => [p.id, p]),
  );
  const max = Math.max(0, ...depth.values());
  return {
    columns: Array.from({ length: max + 1 }, (_, i) =>
      i === 0 ? "Entry" : `Step ${i + 1}`,
    ),
    nodes: program.steps
      .filter((s) => depth.has(s.id))
      .map((s) => ({
        id: s.id,
        label: shortLabel(s),
        column: depth.get(s.id)!,
        value: reach.get(s.id)?.reach ?? 0,
      })),
    links: program.steps.flatMap((s) => {
      const p = reach.get(s.id);
      if (s.type === "decision")
        return [
          { from: s.id, to: s.yes!, value: p?.yes ?? 0 },
          { from: s.id, to: s.no!, value: p?.no ?? 0 },
        ];
      return s.next
        ? [{ from: s.id, to: s.next, value: reach.get(s.next)?.reach ?? 0 }]
        : [];
    }),
    unit: "contacts (projected)",
    note: "Projected contacts per step from this account's measured rates.",
  };
}

function programChecks(
  program: Program,
  client: ReturnType<typeof useClientBrand>,
) {
  const out: { ok: boolean; text: string }[] = [];
  const emails = program.steps.filter((s) => s.type === "email");
  out.push({
    ok: emails.every((e) =>
      e.email?.blocks.some((b) => b.type === "button" && b.text.trim()),
    ),
    text: "Every email has a clear call to action",
  });
  out.push({
    ok: emails.every((e) => (e.email?.subject || "").length <= 60),
    text: "Subjects are 60 characters or fewer",
  });
  // Between two emails on the same path there should be a wait of two days or more.
  const byId = new Map(program.steps.map((s) => [s.id, s]));
  let spaced = true;
  for (const e of emails) {
    let cur = e.next ? byId.get(e.next) : undefined;
    let days = 0;
    while (cur && cur.type !== "email" && cur.type !== "exit") {
      if (cur.type === "wait") days += cur.waitDays || 0;
      cur = cur.next
        ? byId.get(cur.next)
        : cur.yes
          ? byId.get(cur.yes)
          : undefined;
    }
    if (cur?.type === "email" && days < 2) spaced = false;
  }
  out.push({
    ok: spaced,
    text: "At least two days between emails on every path",
  });
  out.push({
    ok: program.steps.some((s) => s.type === "decision"),
    text: "Program reacts to engagement (has a decision)",
  });
  if (client.guardrails?.length)
    out.push({
      ok: true,
      text: `Client rules applied: ${client.guardrails.length} (shown on the home page)`,
    });
  out.push({
    ok: true,
    text: "Unsubscribe link and sender line are added to every email",
  });
  return out;
}

export function NurtureBuilder({
  source,
  report,
  notify,
}: {
  source: Source;
  report: Report | null;
  notify: (m: string) => void;
}) {
  const client = useClientBrand();
  const kit = useKit();
  const [goals, setGoals] = useState<Record<string, string>>({});
  const [goal, setGoal] = useState("welcome");
  const [audience, setAudience] = useState("");
  const [request, setRequest] = useState("");
  const [size, setSize] = useState<number>(1000);
  const sizeTouched = useRef(false);
  const [program, setProgram] = useState<Program | null>(null);
  const [projection, setProjection] = useState<any>(null);
  const [benchmarks, setBenchmarks] = useState<any>(null);
  const [selected, setSelected] = useState("");
  const [note, setNote] = useState("");
  const [generator, setGenerator] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [ask, setAsk] = useState("");
  const [proposal, setProposal] = useState<{
    email: PStep["email"];
    changes: string[];
  } | null>(null);
  useEffect(() => {
    api(`/sources/${source.id}/nurture/benchmarks`)
      .then((r) => {
        setBenchmarks(r.benchmarks);
        setGoals(r.goals);
        // Never overwrite a size the person already typed.
        if (r.benchmarks.contacts && !sizeTouched.current)
          setSize(Math.max(100, r.benchmarks.contacts * 25));
      })
      .catch(setError);
  }, [source.id]);
  // Recalculate the projection after edits.
  const timer = useRef<number | null>(null);
  const reproject = (p: Program, n: number) => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      try {
        const r = await api(`/sources/${source.id}/nurture/project`, {
          program: p,
          audienceSize: n,
        });
        setProjection(r.projection);
        setError(null);
      } catch (e) {
        setError(e);
      }
    }, 350);
  };
  const update = (p: Program) => {
    setProgram(p);
    reproject(p, size);
  };
  const build = async (useAI: boolean) => {
    setBusy(useAI ? "ai" : "template");
    setError(null);
    setProposal(null);
    try {
      const r = await api(`/sources/${source.id}/nurture/build`, {
        goal,
        audience: audience || goals[goal] || "",
        request,
        audienceSize: size,
        useAI,
        reportId: report?.id,
      });
      setProgram(r.program);
      setProjection(r.projection);
      setBenchmarks(r.benchmarks);
      setNote(r.note || "");
      setGenerator(r.generator);
      setSelected(
        r.program.steps.find((s: PStep) => s.type === "email")?.id || "",
      );
    } catch (e) {
      setError(e);
    } finally {
      setBusy("");
    }
  };
  const step = program?.steps.find((s) => s.id === selected);
  const setStep = (id: string, patch: Partial<PStep>) =>
    program &&
    update({
      ...program,
      steps: program.steps.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  const setEmail = (patch: Partial<NonNullable<PStep["email"]>>) =>
    step?.email && setStep(step.id, { email: { ...step.email, ...patch } });
  const refine = async () => {
    if (!step?.email || !report)
      return setError(
        Error("Load an assessment first: AI edits use it as evidence."),
      );
    setBusy("refine");
    setError(null);
    try {
      const r = await api(`/sources/${source.id}/email/refine`, {
        reportId: report.id,
        instruction: ask,
        email: {
          subject: step.email.subject,
          preheader: step.email.preheader,
          blocks: step.email.blocks,
        },
      });
      if (!r.ok) setNote(r.reason);
      else
        setProposal({
          email: {
            subject: r.email.subject,
            preheader: r.email.preheader,
            blocks: r.email.blocks.filter((b: any) =>
              ["heading", "text", "button", "products"].includes(b.type),
            ),
          },
          changes: r.changes,
        });
    } catch (e) {
      setError(e);
    } finally {
      setBusy("");
    }
  };
  const save = async () => {
    if (!program || !report)
      return setError(
        Error("Load an assessment first: a draft is linked to it."),
      );
    setBusy("save");
    try {
      await api(`/sources/${source.id}/nurture/save`, {
        program,
        audienceSize: size,
        reportId: report.id,
      });
      notify(
        "Nurture program saved as a draft. Find it under Follow-up → Drafts for review.",
      );
    } catch (e) {
      setError(e);
    } finally {
      setBusy("");
    }
  };
  const addAfter = (id: string, type: "email" | "wait") => {
    if (!program) return;
    const s = program.steps.find((x) => x.id === id);
    if (!s || s.type === "decision" || s.type === "exit" || !s.next) return;
    const nid = `${type[0]}${Date.now().toString(36).slice(-4)}`;
    const fresh: PStep =
      type === "wait"
        ? { id: nid, type, title: "Wait 3 days", waitDays: 3, next: s.next }
        : {
            id: nid,
            type,
            title: "New email",
            next: s.next,
            email: {
              subject: `A note from ${client.displayName || "our team"}`,
              preheader: "",
              blocks: [
                { type: "heading", text: "A note from our team", url: "" },
                {
                  type: "text",
                  text: "Write the message here, or ask AI to draft it.",
                  url: "",
                },
                {
                  type: "button",
                  text: "Learn more",
                  url: client.website || "",
                },
              ],
            },
          };
    const steps = program.steps.flatMap((x) =>
      x.id === id ? [{ ...x, next: nid }, fresh] : [x],
    );
    update({ ...program, steps });
    if (type === "email") setSelected(nid);
  };
  const remove = (id: string) => {
    if (!program) return;
    const s = program.steps.find((x) => x.id === id);
    if (!s || !["email", "wait"].includes(s.type) || !s.next) return;
    const steps = program.steps
      .filter((x) => x.id !== id)
      .map((x) => ({
        ...x,
        next: x.next === id ? s.next : x.next,
        yes: x.yes === id ? s.next : x.yes,
        no: x.no === id ? s.next : x.no,
      }));
    update({ ...program, steps });
  };
  const html = step?.email
    ? emailHtml(
        (proposal?.email || step.email).blocks.map((b, i) => ({
          ...b,
          id: String(i),
        })),
        kit.theme?.sender || client.displayName || source.name,
        kit,
      )
    : "";
  return (
    <div className="adv">
      <Panel
        title="Nurture Program Builder"
        subtitle="Design a multi-step Eloqua program with AI: entry, emails in the client's brand, waits and engagement decisions. Projections use this account's measured rates. Saved programs are drafts for review; nothing is created in Eloqua."
      >
        <div className="adv-form">
          <Field label="Program goal">
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              aria-label="Program goal"
            >
              {Object.entries(goals).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Audience">
            <input
              value={audience}
              placeholder={
                goals[goal]
                  ? `e.g. ${goals[goal].toLowerCase()} in the last 30 days`
                  : ""
              }
              onChange={(e) => setAudience(e.target.value)}
            />
          </Field>
          <Field label="Planned audience size">
            <input
              type="number"
              min={1}
              value={size}
              aria-label="Planned audience size"
              onChange={(e) => {
                sizeTouched.current = true;
                const n = Math.max(1, Math.round(Number(e.target.value) || 1));
                setSize(n);
                if (program) reproject(program, n);
              }}
            />
          </Field>
        </div>
        <Field label="Tell the AI what you need (optional)">
          <textarea
            rows={2}
            value={request}
            maxLength={1000}
            placeholder="e.g. Three emails over two weeks, friendly tone, push people to book their first appointment"
            onChange={(e) => setRequest(e.target.value)}
          />
        </Field>
        <div className="button-row">
          <Button primary busy={busy === "ai"} onClick={() => build(true)}>
            <Wand2 size={15} /> Build with AI
          </Button>
          <Button busy={busy === "template"} onClick={() => build(false)}>
            Use {client.displayName ? `${client.displayName} ` : ""}template
          </Button>
        </div>
        {note && <p className="notice">{note}</p>}
        {benchmarks?.notes?.map((n: string) => (
          <p key={n} className="muted">
            {n}
          </p>
        ))}
        <ErrorBox error={error} />
      </Panel>

      {program && projection && (
        <>
          <div className="adv-kpis" aria-label="Projected results">
            <Kpi label="Contacts entering" value={fmt(projection.audience)} />
            <Kpi
              label="Emails sent"
              value={fmt(projection.totals.emailsSent)}
            />
            <Kpi
              label="Opens"
              value={fmt(projection.totals.opens)}
              hint="Projected"
            />
            <Kpi
              label="Clicks"
              value={fmt(projection.totals.clicks)}
              hint="Projected"
            />
            <Kpi
              label="Form submissions"
              value={fmt(projection.totals.forms)}
              hint="Projected"
            />
            <Kpi
              label="MQLs"
              value={fmt(projection.totals.mqls)}
              hint="Projected"
            />
          </div>
          <Panel
            title={program.name}
            subtitle={`${generator === "ai" ? "Designed by AI" : "Client template"} · ${projection.note}`}
          >
            <FlowDiagram
              flow={programFlow(program, projection)}
              title="Program flow with projected contacts"
            />
          </Panel>
          <div className="adv-split">
            <Panel
              title="Steps"
              subtitle="Select an email to edit it. Add or remove emails and waits; the projection updates."
            >
              <ol className="adv-steps">
                {program.steps.map((s) => {
                  const Icon = STEP_ICON[s.type];
                  const p = projection.steps.find((x: any) => x.id === s.id);
                  return (
                    <li
                      key={s.id}
                      className={`adv-step t-${s.type} ${s.id === selected ? "active" : ""}`}
                    >
                      <button
                        type="button"
                        className="adv-step-main"
                        onClick={() => s.type === "email" && setSelected(s.id)}
                      >
                        <span className="adv-step-icon">
                          <Icon size={15} />
                        </span>
                        <span>
                          <strong>{s.title}</strong>
                          <small>
                            {s.type === "email" && s.email?.subject}
                            {s.type === "decision" &&
                              `${CONDITION_LABEL[s.condition!]} · yes ${fmt(p?.yes)} / no ${fmt(p?.no)}`}
                            {s.type === "wait" && `${s.waitDays} day(s)`}
                            {s.type !== "decision" &&
                              ` · ${fmt(p?.reach)} contacts`}
                          </small>
                        </span>
                      </button>
                      {s.type === "wait" && (
                        <input
                          className="adv-days"
                          type="number"
                          min={1}
                          max={30}
                          aria-label={`Days for ${s.title}`}
                          value={s.waitDays}
                          onChange={(e) => {
                            const d = Math.min(
                              30,
                              Math.max(
                                1,
                                Math.round(Number(e.target.value) || 1),
                              ),
                            );
                            setStep(s.id, {
                              waitDays: d,
                              title: `Wait ${d} day${d === 1 ? "" : "s"}`,
                            });
                          }}
                        />
                      )}
                      {s.type === "decision" && (
                        <select
                          aria-label={`Condition for ${s.title}`}
                          value={s.condition}
                          onChange={(e) =>
                            setStep(s.id, {
                              condition: e.target.value as PStep["condition"],
                            })
                          }
                        >
                          {Object.entries(CONDITION_LABEL).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      )}
                      <span className="adv-step-tools">
                        {s.next && s.type !== "exit" && (
                          <>
                            <button
                              type="button"
                              title="Add an email after this step"
                              aria-label={`Add email after ${s.title}`}
                              onClick={() => addAfter(s.id, "email")}
                            >
                              <Plus size={13} />
                              <Mail size={13} />
                            </button>
                            <button
                              type="button"
                              title="Add a wait after this step"
                              aria-label={`Add wait after ${s.title}`}
                              onClick={() => addAfter(s.id, "wait")}
                            >
                              <Plus size={13} />
                              <Clock size={13} />
                            </button>
                          </>
                        )}
                        {["email", "wait"].includes(s.type) && s.next && (
                          <button
                            type="button"
                            title="Remove this step"
                            aria-label={`Remove ${s.title}`}
                            onClick={() => remove(s.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ol>
              <h3 className="builder-h">Checks</h3>
              <ul className="checks">
                {programChecks(program, client).map((c, i) => (
                  <li key={i} className={c.ok ? "ok" : "todo"}>
                    {c.ok ? "✓" : "!"} {c.text}
                  </li>
                ))}
              </ul>
              <div className="button-row">
                <Button primary busy={busy === "save"} onClick={save}>
                  <Save size={15} /> Save program as draft
                </Button>
              </div>
            </Panel>
            <Panel
              title={step?.email ? `Email: ${step.title}` : "Email"}
              subtitle="Edit the copy or ask AI; links stay as they are and no numbers are invented."
            >
              {step?.email ? (
                <>
                  <Field label="Step name">
                    <input
                      value={step.title}
                      onChange={(e) =>
                        setStep(step.id, { title: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Subject line">
                    <input
                      value={step.email.subject}
                      maxLength={150}
                      onChange={(e) => setEmail({ subject: e.target.value })}
                    />
                  </Field>
                  <Field label="Preheader">
                    <input
                      value={step.email.preheader}
                      maxLength={200}
                      onChange={(e) => setEmail({ preheader: e.target.value })}
                    />
                  </Field>
                  {step.email.blocks.map((b, i) =>
                    b.type === "products" ? (
                      <p className="notice" key={i} data-testid="program-plan-cards">
                        {readProductBlock(b.text2)?.items.some((x) => x.kind === "plan") ? "Plan cards" : "Website cards"} from the official website ({readProductBlock(b.text2)?.items.map((x) => x.title).join(", ")}):{" "}
                        {readProductBlock(b.text2)?.items.some((x) => x.kind === "plan") ? "names, coverage and prices" : "titles and descriptions"} as published
                        {readProductBlock(b.text2)?.checkedAt ? ` on ${shortDate(readProductBlock(b.text2)!.checkedAt)}` : ""}. They are not
                        edited here; check them on the website before sending.
                      </p>
                    ) : (
                    <Field
                      key={i}
                      label={
                        b.type === "button"
                          ? "Button text"
                          : b.type === "heading"
                            ? "Heading"
                            : "Text"
                      }
                    >
                      {b.type === "text" ? (
                        <textarea
                          rows={3}
                          value={b.text}
                          onChange={(e) =>
                            setEmail({
                              blocks: step.email!.blocks.map((x, j) =>
                                j === i ? { ...x, text: e.target.value } : x,
                              ),
                            })
                          }
                        />
                      ) : (
                        <input
                          value={b.text}
                          onChange={(e) =>
                            setEmail({
                              blocks: step.email!.blocks.map((x, j) =>
                                j === i ? { ...x, text: e.target.value } : x,
                              ),
                            })
                          }
                        />
                      )}
                    </Field>
                    ),
                  )}
                  <div className="ai-line">
                    <input
                      aria-label="Ask AI to change this email"
                      value={ask}
                      placeholder="e.g. Make it warmer and shorter"
                      onChange={(e) => setAsk(e.target.value)}
                    />
                    <Button
                      busy={busy === "refine"}
                      disabled={ask.trim().length < 3 || !!proposal}
                      onClick={refine}
                    >
                      <Sparkles size={15} /> Refine with AI
                    </Button>
                  </div>
                  {proposal && (
                    <div className="refine-proposal">
                      <b>AI proposal (not applied yet)</b>
                      <ul>
                        {(proposal.changes.length
                          ? proposal.changes
                          : ["See the preview"]
                        ).map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                      <div className="button-row">
                        <Button
                          primary
                          onClick={() => {
                            setEmail(proposal.email!);
                            setProposal(null);
                            setAsk("");
                          }}
                        >
                          Apply changes
                        </Button>
                        <Button onClick={() => setProposal(null)}>
                          Discard
                        </Button>
                      </div>
                    </div>
                  )}
                  {proposal && (
                    <p className="refine-banner">Preview of the AI proposal.</p>
                  )}
                  <EmailPreview
                    subject={(proposal?.email || step.email).subject}
                    preheader={(proposal?.email || step.email).preheader}
                    html={html}
                    from={client.displayName || source.name}
                  />
                </>
              ) : (
                <p className="muted">Select an email step to edit it.</p>
              )}
            </Panel>
          </div>
          <Panel
            title="Measured rates behind the projection"
            subtitle="From this snapshot (Σ numerator / Σ denominator). Rates with small samples are less reliable."
          >
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rate</th>
                    <th>Measured</th>
                    <th>Sample</th>
                    <th>Formula</th>
                  </tr>
                </thead>
                <tbody>
                  {projection.assumptions.map((a: any) => (
                    <tr key={a.label}>
                      <td>{a.label}</td>
                      <td>{fmtPct(a.rate)}</td>
                      <td>{fmt(a.sample)}</td>
                      <td className="muted">{a.formula}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

/* ================================ Unity: activation plan ================================ */

export function ActivationPanel({
  source,
  report,
  definition,
  name,
  ready,
  notify,
}: {
  source: Source;
  report: Report | null;
  definition: unknown;
  name: string;
  ready: boolean;
  notify: (m: string) => void;
}) {
  const [r, setR] = useState<any>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState<unknown>(null);
  const plan = async () => {
    setBusy("plan");
    setError(null);
    try {
      const out = await api(`/sources/${source.id}/audience/activation`, {
        definition,
        useAI: true,
        reportId: report?.id,
      });
      if (!out.ok) setError(Error(out.error));
      else setR(out);
    } catch (e) {
      setError(e);
    } finally {
      setBusy("");
    }
  };
  const save = async () => {
    if (!report)
      return setError(
        Error("Load an assessment first: a draft is linked to it."),
      );
    setBusy("save");
    try {
      await api(`/sources/${source.id}/audience/activation/save`, {
        definition,
        name,
        actions: r.ai.actions,
        reportId: report.id,
      });
      notify(
        "Activation plan saved as a draft. Find it under Follow-up → Drafts for review.",
      );
    } catch (e) {
      setError(e);
    } finally {
      setBusy("");
    }
  };
  const p = r?.plan;
  const share = (n: number) =>
    p?.audienceSize ? `${Math.round((n / p.audienceSize) * 100)}%` : "";
  return (
    <section className="adv-activation" aria-label="Activation plan">
      <div className="adv-activation-head">
        <div>
          <h3>
            <Sparkles size={16} /> Activation plan
          </h3>
          <small className="muted">
            Who in this audience can really be reached, on which channel and
            destination, what blocks the rest, and what to do next.
          </small>
        </div>
        <Button primary busy={busy === "plan"} disabled={!ready} onClick={plan}>
          Plan activation
        </Button>
      </div>
      <ErrorBox error={error} />
      {p && (
        <>
          <div className="adv-kpis">
            <Kpi label="Audience" value={fmt(p.audienceSize)} />
            <Kpi
              label="Email-ready"
              value={fmt(p.channels[0].ready)}
              hint={share(p.channels[0].ready)}
            />
            <Kpi
              label="SMS-ready"
              value={fmt(p.channels[1].ready)}
              hint={share(p.channels[1].ready)}
            />
            <Kpi
              label="Reachable on any channel"
              value={fmt(p.reachableAny)}
              hint={share(p.reachableAny)}
            />
            <Kpi
              label="Recommended channel"
              value={
                p.recommendedChannel
                  ? p.recommendedChannel.toUpperCase()
                  : "None"
              }
            />
          </div>
          <div className="adv-split">
            <div>
              <h4>Why people cannot be reached</h4>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Channel</th>
                      <th>Ready</th>
                      <th>No contact field</th>
                      <th>Consent denied</th>
                      <th>Consent expired</th>
                      <th>No consent record</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.channels.map((c: any) => (
                      <tr key={c.channel}>
                        <td>{c.channel.toUpperCase()}</td>
                        <td>
                          <b>{fmt(c.ready)}</b>
                        </td>
                        <td>{fmt(c.blocked.missingField)}</td>
                        <td>{fmt(c.blocked.denied)}</td>
                        <td>{fmt(c.blocked.expired)}</td>
                        <td>{fmt(c.blocked.noConsentRecord)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h4>Destinations</h4>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Destination</th>
                      <th>Eligible</th>
                      <th>Missing fields</th>
                      <th>Without consent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.destinations.map((d: any) => (
                      <tr key={d.id}>
                        <td>{d.name}</td>
                        <td>
                          <b>{fmt(d.eligible)}</b> {share(d.eligible)}
                        </td>
                        <td>
                          {Object.entries(d.missing)
                            .map(([f, n]) => `${f} ${n}`)
                            .join(" · ") || "none"}
                        </td>
                        <td>{fmt(d.noConsent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <h4>Identity and data quality</h4>
              <ul className="adv-bars">
                {p.completeness.map((c: any) => (
                  <li key={c.field}>
                    <span>{c.field}</span>
                    <span className="adv-bar">
                      <i
                        style={{
                          width: `${p.audienceSize ? (c.present / p.audienceSize) * 100 : 0}%`,
                        }}
                      />
                    </span>
                    <small>{share(c.present)}</small>
                  </li>
                ))}
              </ul>
              <p className="muted">
                {fmt(p.identity.merged)} profiles merged from several sources ·{" "}
                {fmt(p.identity.unlinked)} unlinked source records ·{" "}
                {fmt(p.identity.singleSource)} from one source
              </p>
              <h4>Countries</h4>
              <p className="chips">
                {p.countries.map((c: any) => (
                  <span key={c.country} className="chip">
                    {c.country} · {c.count}
                  </span>
                ))}
              </p>
            </div>
          </div>
          <div className="adv-ai">
            <h4>
              <Sparkles size={15} />{" "}
              {r.ai.generator === "ai"
                ? "AI plan"
                : "Plan (rule-based; add an AI key for an AI plan)"}
            </h4>
            {r.ai.summary?.map((s: string, i: number) => (
              <p key={i}>{s}</p>
            ))}
            <ol>
              {r.ai.actions.map((a: string, i: number) => (
                <li key={i}>{a}</li>
              ))}
            </ol>
          </div>
          <p className="muted small">{p.basis}</p>
          <div className="button-row">
            <Button busy={busy === "save"} onClick={save}>
              <Save size={15} /> Save activation plan as draft
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

/* ================================ Infinity: journey what-if ================================ */

export function JourneyWhatIf({
  source,
  report,
}: {
  source: Source;
  report: Report | null;
}) {
  const [opts, setOpts] = useState<any>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const [changes, setChanges] = useState<Record<number, number>>({});
  const [r, setR] = useState<any>(null);
  const [fixes, setFixes] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    api(`/sources/${source.id}/journey/options`)
      .then((o) => {
        setOpts(o);
        setSteps(o.suggested);
      })
      .catch(setError);
  }, [source.id]);
  useEffect(() => {
    if (!steps.length) return;
    const t = window.setTimeout(() => {
      api(`/sources/${source.id}/journey/whatif`, { steps, changes })
        .then((x) => {
          setR(x);
          setError(null);
        })
        .catch(setError);
    }, 250);
    return () => window.clearTimeout(t);
  }, [steps, changes, source.id]);
  const suggest = async () => {
    setBusy(true);
    setError(null);
    try {
      setFixes(
        await api(`/sources/${source.id}/journey/fixes`, {
          steps,
          reportId: report?.id,
        }),
      );
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  const w = r?.whatIf;
  const max = w
    ? Math.max(1, ...w.rows.map((x: any) => Math.max(x.sessions, x.projected)))
    : 1;
  return (
    <div className="adv">
      <Panel
        title="Journey What-If"
        subtitle="The measured funnel from this snapshot's events. Improve any step's continuation and see the projected conversions; then ask AI what to change on each step."
      >
        {opts && !opts.conversionEvent && (
          <p className="notice">
            No conversion event is set for this source; the last step is used as
            the goal.
          </p>
        )}
        <div className="adv-funnel-steps" aria-label="Funnel steps">
          {steps.map((s, i) => (
            <span key={i} className="adv-funnel-step">
              <select
                aria-label={`Step ${i + 1}`}
                value={s}
                onChange={(e) => {
                  setSteps(steps.map((x, j) => (j === i ? e.target.value : x)));
                  setChanges({});
                  setFixes(null);
                }}
              >
                {opts?.events.map((e: any) => (
                  <option key={e.event} value={e.event}>
                    {e.event.replace(/_/g, " ")} ({e.sessions})
                  </option>
                ))}
              </select>
              {steps.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove step ${i + 1}`}
                  onClick={() => {
                    setSteps(steps.filter((_, j) => j !== i));
                    setChanges({});
                  }}
                >
                  <Trash2 size={13} />
                </button>
              )}
              {i < steps.length - 1 && (
                <ArrowDown size={14} className="adv-arrow" />
              )}
            </span>
          ))}
          {steps.length < 8 && opts && (
            <Button onClick={() => setSteps([...steps, opts.events[0].event])}>
              <Plus size={14} /> Add step
            </Button>
          )}
        </div>
        <ErrorBox error={error} />
      </Panel>
      {w && (
        <>
          <div className="adv-kpis" aria-label="Journey results">
            <Kpi label="Sessions" value={fmt(w.rows[0].sessions)} />
            <Kpi
              label="Measured conversions"
              value={fmt(w.measured.conversions)}
              hint={fmtPct(w.measured.conversionRate)}
            />
            <Kpi
              label="Projected conversions"
              value={fmt(w.projected.conversions)}
              hint={fmtPct(w.projected.conversionRate)}
            />
            <Kpi label="Gain" value={(w.gain >= 0 ? "+" : "") + fmt(w.gain)} />
            <Kpi
              label="Weakest step"
              value={w.weakestStep || "n/a"}
              hint="Lowest measured continuation"
            />
          </div>
          <Panel title="Funnel: measured and projected" subtitle={w.note}>
            <ul className="adv-funnel">
              {w.rows.map((x: any, i: number) => (
                <li key={i} className={x.label === w.weakestStep ? "weak" : ""}>
                  <div className="adv-funnel-label">
                    <strong>{x.label}</strong>
                    <small>
                      {i === 0
                        ? "All sessions"
                        : `continues ${fmtPct(x.rate)}${x.newRate !== x.rate ? ` → ${fmtPct(x.newRate)}` : ""}`}
                      {x.page ? ` · mostly on ${x.page}` : ""}
                    </small>
                  </div>
                  <div className="adv-funnel-bars">
                    <span
                      className="m"
                      style={{ width: `${(x.sessions / max) * 100}%` }}
                    >
                      {fmt(x.sessions)}
                    </span>
                    {x.projected !== x.sessions && (
                      <span
                        className="p"
                        style={{ width: `${(x.projected / max) * 100}%` }}
                      >
                        {fmt(x.projected)}
                      </span>
                    )}
                  </div>
                  {i > 0 && (
                    <label className="adv-slider">
                      <span>Improve by {changes[i] || 0} pts</span>
                      <input
                        type="range"
                        min={-20}
                        max={30}
                        step={1}
                        value={changes[i] || 0}
                        aria-label={`Change continuation for ${x.label}`}
                        onChange={(e) =>
                          setChanges({
                            ...changes,
                            [i]: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                  )}
                </li>
              ))}
            </ul>
            <div className="button-row">
              <Button onClick={() => setChanges({})}>Reset changes</Button>
              <Button primary busy={busy} onClick={suggest}>
                <Wand2 size={15} /> Suggest fixes with AI
              </Button>
            </div>
          </Panel>
          <Panel
            title="Page evidence per step"
            subtitle="From saved page reports for the page where each step most often happens."
          >
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Step</th>
                    <th>Page</th>
                    <th>Bounce rate</th>
                    <th>Exit rate</th>
                    <th>Avg time on page</th>
                  </tr>
                </thead>
                <tbody>
                  {r.evidence.map((e: any) => (
                    <tr key={e.label}>
                      <td>{e.label}</td>
                      <td>{e.page || "n/a"}</td>
                      <td>{fmtPct(e.bounceRate)}</td>
                      <td>{fmtPct(e.exitRate)}</td>
                      <td>
                        {e.avgTimeSeconds === null
                          ? "n/a"
                          : `${e.avgTimeSeconds}s`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          {fixes && (
            <Panel
              title={
                fixes.generator === "ai"
                  ? "AI fix suggestions"
                  : "Fix suggestions (rule-based; add an AI key for AI suggestions)"
              }
              subtitle="Proposals to test, not facts. Measure the step again after each change."
            >
              <div className="adv-fixes">
                {fixes.steps.map((s: any) => (
                  <div
                    key={s.step}
                    className={`adv-fix ${s.step === w.weakestStep ? "weak" : ""}`}
                  >
                    <h4>
                      <CheckCircle2 size={15} /> {s.step}
                    </h4>
                    <ul>
                      {s.fixes.map((f: string, i: number) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </>
      )}
    </div>
  );
}

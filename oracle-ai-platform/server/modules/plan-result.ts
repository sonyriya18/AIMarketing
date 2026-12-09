// Saved result of a guided planner (AI Simulator), in the same shape as the other scenarios.
import { planScenario, type PlanApp } from "../../shared/planner";
import type { ScenarioResult } from "./types";

const show = (v: number | null) =>
  v == null ? null : String(Math.round(v * 100) / 100);

export function planResult(app: PlanApp, input: Record<string, unknown>): ScenarioResult {
  const { spec, base, chosen, rows } = planScenario(app, input);
  const money = rows.some((r) => r.unit === "money");
  const currency = String(input.currency || "").toUpperCase();
  if (money && !/^[A-Z]{3}$/.test(currency))
    throw Error("A money value needs the report currency");
  return {
    kind: "assumption",
    formulaVersion: spec.formulaVersion,
    formula: spec.formula,
    measured: Object.fromEntries(spec.inputs.map((i) => [i.label, show(base[i.key])])),
    assumed: Object.fromEntries(
      spec.levers
        .filter((l) => chosen[l.id] != null)
        .map((l) => [l.label, `${show(chosen[l.id]!)}%`]),
    ),
    projected: Object.fromEntries(
      rows.flatMap((r) => [
        [`${r.label}: now`, show(r.now)],
        [`${r.label}: with plan`, show(r.plan)],
      ]),
    ),
    unit: spec.headline,
    currency: money ? currency : undefined,
    note: "Planning numbers from your measured snapshot and your assumptions. Not a forecast, and it does not change Oracle data.",
  };
}

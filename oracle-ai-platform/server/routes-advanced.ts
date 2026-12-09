// API for the advanced builders: Eloqua nurture programs, Unity activation plans and Infinity
// journey what-if. Reading needs access to the source; anything that calls the AI or saves a
// draft needs write access and counts towards the workspace's daily AI budget.
import type express from "express";
import { z } from "zod";
import type { Database } from "./db";
import type { Config } from "./config";
import { asyncRoute, requireWorkspace, sourceAccess } from "./auth";
import { HttpError, id, audit } from "./security";
import { approvedDocuments } from "./routes-data";
import { datasetRecords, reportAccess } from "./context";
import {
  GOALS,
  activationPlan,
  activationWithAI,
  conversionEventOf,
  eloquaBenchmarks,
  journeyFixesWithAI,
  journeyFunnel,
  journeyOptions,
  journeyWhatIf,
  programTemplate,
  programWithAI,
  projectProgram,
  stageEvidence,
  validateProgram,
  withComparePlans,
  type GoalId,
  type Program,
} from "./advanced";
import { discoverFields, validateDefinition } from "./modules/unity";
import type { Brand } from "../shared/clients";
import { loadCatalog } from "./routes-catalog";

const goal = z.enum(Object.keys(GOALS) as [GoalId, ...GoalId[]]);

export function registerAdvanced(
  api: express.Router,
  db: Database,
  cfg: Config,
) {
  const brandOf = async (workspaceId: string): Promise<Brand> =>
    (await db.query("SELECT brand FROM workspaces WHERE id=$1", [workspaceId]))
      .rows[0]?.brand || {};
  const recordsOf = async (s: Awaited<ReturnType<typeof sourceAccess>>) =>
    db.tenant(s.workspaceId, (tx) => datasetRecords(tx, s.workspaceId, s));
  /** Counts an AI call against the daily budget (only when AI is configured). */
  const spendAi = async (
    req: express.Request,
    sourceId: string,
    reportId: string,
    purpose: string,
    question: string,
  ) => {
    if (cfg.aiProvider === "none") return;
    const c = requireWorkspace(req, true);
    const { report } = await reportAccess(db, req, reportId);
    if (report.sourceId !== sourceId)
      throw new HttpError(422, "Report belongs to a different source");
    await db.tenant(c.workspaceId, async (tx) => {
      await tx.query("SELECT id FROM workspaces WHERE id=$1 FOR UPDATE", [
        c.workspaceId,
      ]);
      const n = (
        await tx.query(
          "SELECT count(*)::int AS n FROM ai_runs WHERE workspace_id=$1 AND created_at>=date_trunc('day',now())",
          [c.workspaceId],
        )
      ).rows[0].n;
      if (n >= cfg.aiLimit)
        throw new HttpError(429, "Workspace AI daily budget reached");
      await tx.query(
        "INSERT INTO ai_runs(id,workspace_id,source_id,report_id,user_id,purpose,question,provider,model,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'completed')",
        [
          id(),
          c.workspaceId,
          sourceId,
          reportId,
          c.userId,
          purpose,
          question.slice(0, 2000),
          cfg.aiProvider,
          cfg.aiModel,
        ],
      );
    });
  };
  const saveDraft = async (
    req: express.Request,
    s: Awaited<ReturnType<typeof sourceAccess>>,
    reportId: string,
    draftType: string,
    title: string,
    content: Record<string, string>,
    generator: string,
  ) => {
    const c = requireWorkspace(req, true);
    const { report } = await reportAccess(db, req, reportId);
    if (report.sourceId !== s.id)
      throw new HttpError(422, "Report belongs to a different source");
    for (const v of Object.values(content))
      if (v.length > 20000) throw new HttpError(422, "Draft is too large");
    const did = id();
    await db.tenant(c.workspaceId, async (tx) => {
      await tx.query(
        "INSERT INTO drafts(id,workspace_id,source_id,report_id,finding_id,draft_type,title,content,generator,created_by) VALUES($1,$2,$3,$4,NULL,$5,$6,$7,$8,$9)",
        [
          did,
          c.workspaceId,
          s.id,
          report.id,
          draftType,
          title.slice(0, 200),
          JSON.stringify(content),
          generator,
          c.userId,
        ],
      );
      await tx.query(
        "INSERT INTO draft_revisions(id,workspace_id,draft_id,version,content,status,note,created_by) VALUES($1,$2,$3,1,$4,'draft',$5,$6)",
        [
          id(),
          c.workspaceId,
          did,
          JSON.stringify(content),
          `Saved from the ${draftType.replace("_", " ")} builder`,
          c.userId,
        ],
      );
      await audit(tx, c.workspaceId, c.userId, "draft.created", did, {
        generator,
        draftType,
      });
    });
    return did;
  };

  /* ------------------------------ Eloqua nurture programs ------------------------------ */
  const eloquaSource = async (req: express.Request, write = false) => {
    const s = await sourceAccess(db, req, String(req.params.id), write);
    if (s.app !== "eloqua")
      throw new HttpError(422, "Nurture programs belong to Eloqua sources");
    return s;
  };
  api.get(
    "/sources/:id/nurture/benchmarks",
    asyncRoute(async (req, res) => {
      const s = await eloquaSource(req);
      const { records } = await recordsOf(s);
      res.json({ benchmarks: eloquaBenchmarks(records), goals: GOALS });
    }),
  );
  api.post(
    "/sources/:id/nurture/build",
    asyncRoute(async (req, res) => {
      const s = await eloquaSource(req, true);
      const v = z
        .object({
          goal,
          audience: z.string().trim().max(300).default(""),
          request: z.string().trim().max(1000).default(""),
          audienceSize: z.number().int().min(1).max(10_000_000).optional(),
          useAI: z.boolean().default(false),
          reportId: z.string().optional(),
        })
        .parse(req.body);
      const { records } = await recordsOf(s);
      const bm = eloquaBenchmarks(records);
      const brand = await brandOf(s.workspaceId);
      let built: {
        program: Program;
        generator: string;
        model?: string | null;
        note: string;
      };
      if (v.useAI && cfg.aiProvider !== "none") {
        if (!v.reportId)
          throw new HttpError(
            422,
            "Load an assessment first: AI programs use it as evidence",
          );
        await spendAi(
          req,
          s.id,
          v.reportId,
          "nurture_program",
          `${GOALS[v.goal]}: ${v.request || v.audience}`,
        );
        built = await programWithAI(
          cfg,
          v.goal,
          v.audience,
          v.request,
          brand,
          await approvedDocuments(db, s.workspaceId, s.id),
          bm,
        );
      } else
        built = {
          program: programTemplate(v.goal, brand, v.audience),
          generator: "template",
          note: v.useAI
            ? "AI is not configured: showing the client template. Add your OpenAI key with 1-SETUP.cmd."
            : "",
        };
      // Plans published on the official website: add a "compare plans" email.
      built.program = withComparePlans(built.program, await loadCatalog(db, s.workspaceId).catch(() => null), v.goal, brand);
      const size = v.audienceSize || bm.contacts || 1000;
      res.json({
        ...built,
        benchmarks: bm,
        projection: projectProgram(built.program, bm, size),
      });
    }),
  );
  api.post(
    "/sources/:id/nurture/project",
    asyncRoute(async (req, res) => {
      const s = await eloquaSource(req);
      const v = z
        .object({
          program: z.unknown(),
          audienceSize: z.number().int().min(1).max(10_000_000),
        })
        .parse(req.body);
      const brand = await brandOf(s.workspaceId);
      const { records } = await recordsOf(s);
      let program: Program;
      try {
        // Edited programs keep the numbers the person typed; only structure and links are checked here.
        program = validateProgram(v.program, brand, JSON.stringify(v.program));
      } catch (e) {
        throw new HttpError(422, "Program: " + (e as Error).message);
      }
      const bm = eloquaBenchmarks(records);
      res.json({
        program,
        projection: projectProgram(program, bm, v.audienceSize),
        benchmarks: bm,
      });
    }),
  );
  api.post(
    "/sources/:id/nurture/save",
    asyncRoute(async (req, res) => {
      const s = await eloquaSource(req, true);
      const v = z
        .object({
          program: z.unknown(),
          audienceSize: z.number().int().min(1).max(10_000_000),
          reportId: z.string(),
        })
        .parse(req.body);
      const brand = await brandOf(s.workspaceId);
      let program: Program;
      try {
        program = validateProgram(v.program, brand, JSON.stringify(v.program));
      } catch (e) {
        throw new HttpError(422, "Program: " + (e as Error).message);
      }
      const { records } = await recordsOf(s);
      const p = projectProgram(
        program,
        eloquaBenchmarks(records),
        v.audienceSize,
      );
      const did = await saveDraft(
        req,
        s,
        v.reportId,
        "nurture_program",
        program.name,
        {
          name: program.name,
          goal: program.goal,
          audience: `${program.audience} (planned size ${v.audienceSize})`,
          summary: program.steps
            .map(
              (x) =>
                `${x.type.toUpperCase()}: ${x.title}${x.email ? ` — subject "${x.email.subject}"` : ""}${x.waitDays ? ` (${x.waitDays} days)` : ""}`,
            )
            .join("\n"),
          projection: `Projected from measured rates: opens ${p.totals.opens ?? "n/a"}, clicks ${p.totals.clicks ?? "n/a"}, form submissions ${p.totals.forms ?? "n/a"}, MQLs ${p.totals.mqls ?? "n/a"}. ${p.note}`,
          program: JSON.stringify(program),
        },
        "builder",
      );
      res.status(201).json({ id: did });
    }),
  );

  /* ------------------------------ Unity activation plans ------------------------------ */
  api.post(
    "/sources/:id/audience/activation",
    asyncRoute(async (req, res) => {
      const s = await sourceAccess(db, req, String(req.params.id));
      if (s.app !== "unity")
        throw new HttpError(422, "Activation plans belong to Unity sources");
      const v = z
        .object({
          definition: z.unknown(),
          useAI: z.boolean().default(false),
          reportId: z.string().optional(),
        })
        .parse(req.body);
      const { records, dataset } = await recordsOf(s);
      const fields = discoverFields(
        records.filter((r) => r.type === "profile"),
      );
      let definition;
      try {
        definition = validateDefinition(v.definition, fields);
      } catch (e) {
        throw new HttpError(
          422,
          "Audience definition: " + (e as Error).message,
        );
      }
      if (dataset.metadata?.completeness === "partial")
        return res.json({
          ok: false,
          error:
            "Activation plan withheld: the active profile snapshot is partial.",
        });
      const asOf = String(
        dataset.as_of || dataset.metadata?.asOf || new Date().toISOString(),
      );
      const plan = activationPlan(records, definition, asOf);
      const brand = await brandOf(s.workspaceId);
      let ai: Awaited<ReturnType<typeof activationWithAI>>;
      if (v.useAI && cfg.aiProvider !== "none" && v.reportId) {
        await spendAi(
          req,
          s.id,
          v.reportId,
          "activation_plan",
          "Activation plan",
        );
        ai = await activationWithAI(
          cfg,
          plan,
          brand,
          await approvedDocuments(db, s.workspaceId, s.id),
        );
      } else
        ai = await activationWithAI(
          { ...cfg, aiProvider: "none" },
          plan,
          brand,
          [],
        );
      res.json({ ok: true, definition, plan, ai });
    }),
  );
  api.post(
    "/sources/:id/audience/activation/save",
    asyncRoute(async (req, res) => {
      const s = await sourceAccess(db, req, String(req.params.id), true);
      if (s.app !== "unity")
        throw new HttpError(422, "Activation plans belong to Unity sources");
      const v = z
        .object({
          definition: z.unknown(),
          name: z.string().trim().min(1).max(160),
          actions: z.array(z.string().max(300)).max(10),
          reportId: z.string(),
        })
        .parse(req.body);
      const { records, dataset } = await recordsOf(s);
      const definition = validateDefinition(
        v.definition,
        discoverFields(records.filter((r) => r.type === "profile")),
      );
      const plan = activationPlan(
        records,
        definition,
        String(dataset.as_of || new Date().toISOString()),
      );
      const did = await saveDraft(
        req,
        s,
        v.reportId,
        "activation_plan",
        `Activation: ${v.name}`,
        {
          audience: `${v.name} · ${plan.audienceSize} people in the snapshot`,
          definition: JSON.stringify(definition),
          reach: plan.channels
            .map(
              (c) =>
                `${c.channel}: ${c.ready} ready · missing field ${c.blocked.missingField} · denied ${c.blocked.denied} · expired ${c.blocked.expired} · no consent record ${c.blocked.noConsentRecord}`,
            )
            .join("\n"),
          destinations: plan.destinations
            .map(
              (d) =>
                `${d.name}: ${d.eligible} eligible of ${plan.audienceSize}`,
            )
            .join("\n"),
          actions: v.actions.join("\n"),
        },
        "builder",
      );
      res.status(201).json({ id: did });
    }),
  );

  /* ------------------------------ Infinity journey what-if ------------------------------ */
  const infinitySource = async (req: express.Request, write = false) => {
    const s = await sourceAccess(db, req, String(req.params.id), write);
    if (s.app !== "infinity")
      throw new HttpError(422, "Journey what-if belongs to Infinity sources");
    return s;
  };
  api.get(
    "/sources/:id/journey/options",
    asyncRoute(async (req, res) => {
      const s = await infinitySource(req);
      const { records } = await recordsOf(s);
      res.json(journeyOptions(s, records));
    }),
  );
  const stepsBody = z.object({
    steps: z.array(z.string().trim().min(1).max(80)).min(1).max(8),
    changes: z.record(z.string(), z.number().min(-100).max(100)).default({}),
  });
  api.post(
    "/sources/:id/journey/whatif",
    asyncRoute(async (req, res) => {
      const s = await infinitySource(req);
      const v = stepsBody.parse(req.body);
      const { records } = await recordsOf(s);
      const funnel = journeyFunnel(records, v.steps);
      const changes = Object.fromEntries(
        Object.entries(v.changes).map(([k, x]) => [Number(k), x]),
      );
      res.json({
        whatIf: journeyWhatIf(funnel, changes),
        evidence: stageEvidence(records, funnel),
        conversionEvent: conversionEventOf(s, records),
      });
    }),
  );
  api.post(
    "/sources/:id/journey/fixes",
    asyncRoute(async (req, res) => {
      const s = await infinitySource(req, true);
      const v = stepsBody
        .extend({ reportId: z.string().optional() })
        .parse(req.body);
      const { records } = await recordsOf(s);
      const funnel = journeyFunnel(records, v.steps);
      const whatIf = journeyWhatIf(funnel, {});
      const evidence = stageEvidence(records, funnel);
      const brand = await brandOf(s.workspaceId);
      if (cfg.aiProvider !== "none" && v.reportId) {
        await spendAi(
          req,
          s.id,
          v.reportId,
          "journey_fixes",
          `Journey fixes: ${v.steps.join(" > ")}`,
        );
        return res.json(
          await journeyFixesWithAI(
            cfg,
            whatIf,
            evidence,
            brand,
            await approvedDocuments(db, s.workspaceId, s.id),
          ),
        );
      }
      res.json(
        await journeyFixesWithAI(
          { ...cfg, aiProvider: "none" },
          whatIf,
          evidence,
          brand,
          [],
        ),
      );
    }),
  );
}

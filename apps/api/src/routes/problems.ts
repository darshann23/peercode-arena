import { Router } from "express";
import { z } from "zod";
import { dataStore, ProblemRecord } from "../lib/dataStore";
import { jwtAuth } from "../middleware/jwtAuth";
import { requireRole } from "../middleware/requireRole";

const router = Router();

function maskHiddenCases(problem: ProblemRecord, role: string) {
  if (role === "INTERVIEWER" || role === "ADMIN") return problem;
  return {
    ...problem,
    testCases: problem.testCases.map((tc) =>
      tc.isHidden
        ? { ...tc, inputData: "[Hidden Test Case]", expectedOut: "[Hidden]" }
        : tc
    ),
  };
}

const createProblemSchema = z.object({
  title: z.string().min(3).max(200),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  topicTags: z.array(z.string().min(1)).min(1),
  statementMd: z.string().min(10),
  starterCode: z.record(z.string()),
  testCases: z
    .array(
      z.object({
        inputData: z.string().min(1),
        expectedOut: z.string().min(1),
        isHidden: z.boolean().default(false),
        explanation: z.string().optional(),
      })
    )
    .min(1),
});

router.get("/", jwtAuth, async (req, res) => {
  const { difficulty, topic, search } = req.query as Record<string, string | undefined>;
  const problems = await dataStore.listProblems({ difficulty, topic, search });
  res.json({
    problems: problems.map((p) => maskHiddenCases(p, req.user!.role)),
  });
});

router.get("/:id", jwtAuth, async (req, res) => {
  const problem = await dataStore.getProblemById(String(req.params.id));
  if (!problem) {
    res.status(404).json({ error: "Problem not found" });
    return;
  }
  res.json({ problem: maskHiddenCases(problem, req.user!.role) });
});

router.post("/", jwtAuth, requireRole("INTERVIEWER", "ADMIN"), async (req, res) => {
  const parsed = createProblemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid problem payload", details: parsed.error.flatten() });
    return;
  }
  const problem = await dataStore.createProblem({
    ...parsed.data,
    createdById: req.user!.userId,
  });
  res.status(201).json({ problem });
});

router.delete("/:id", jwtAuth, requireRole("ADMIN"), async (req, res) => {
  const deleted = await dataStore.deleteProblem(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ error: "Problem not found" });
    return;
  }
  res.json({ deleted: true });
});

export default router;

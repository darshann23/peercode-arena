import { Router } from "express";
import { z } from "zod";
import { dataStore } from "../lib/dataStore";
import { jwtAuth } from "../middleware/jwtAuth";
import { evaluateWithGemini } from "../services/geminiEvaluator";

const router = Router();

const evaluateSchema = z.object({
  problemId: z.string().min(1),
  submissionId: z.string().optional().nullable(),
  language: z.string().min(1),
  sourceCode: z.string().min(1),
  explanation: z.string().optional().nullable(),
  status: z.string().optional(),
});

router.post("/evaluate", jwtAuth, async (req, res) => {
  const parsed = evaluateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid evaluation payload", details: parsed.error.flatten() });
    return;
  }

  const problem = await dataStore.getProblemById(parsed.data.problemId);
  if (!problem) {
    res.status(404).json({ error: "Problem not found" });
    return;
  }

  const result = await evaluateWithGemini({
    problemTitle: problem.title,
    problemStatement: problem.statementMd,
    language: parsed.data.language,
    sourceCode: parsed.data.sourceCode,
    explanation: parsed.data.explanation,
    status: parsed.data.status,
  });

  if (parsed.data.submissionId) {
    await dataStore.updateSubmission(parsed.data.submissionId, {
      aiScorecard: result.scorecard,
    });
  }

  res.json(result);
});

export default router;

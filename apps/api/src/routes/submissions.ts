import { Router } from "express";
import { z } from "zod";
import { dataStore } from "../lib/dataStore";
import { jwtAuth } from "../middleware/jwtAuth";
import { enqueueSubmission } from "../queue/submissionQueue";
import { executeCustomInputInSandbox } from "../services/judge0Client";

const router = Router();

const submitSchema = z.object({
  problemId: z.string().min(1),
  roomCode: z.string().optional().nullable(),
  language: z.enum(["javascript", "python", "java", "cpp", "sql"]),
  sourceCode: z.string().min(1),
  explanation: z.string().optional().nullable(),
  mode: z.enum(["run", "submit"]).default("submit"),
});

router.get("/", jwtAuth, async (req, res) => {
  const { problemId, roomId } = req.query as Record<string, string | undefined>;
  const userId = req.user!.role === "CANDIDATE" ? req.user!.userId : undefined;
  const submissions = await dataStore.listSubmissions({ userId, problemId, roomId });
  res.json({ submissions });
});

router.get("/:id", jwtAuth, async (req, res) => {
  const submission = await dataStore.getSubmissionById(String(req.params.id));
  if (!submission) {
    res.status(404).json({ error: "Submission not found" });
    return;
  }
  if (req.user!.role === "CANDIDATE" && submission.userId !== req.user!.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  res.json({ submission });
});

const customRunSchema = z.object({
  language: z.enum(["javascript", "python", "java", "cpp", "sql"]),
  sourceCode: z.string().min(1),
  customInput: z.string().min(1),
});

router.post("/custom", jwtAuth, async (req, res) => {
  const parsed = customRunSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid custom run payload" });
    return;
  }
  const result = await executeCustomInputInSandbox(parsed.data);
  res.json(result);
});

router.post("/", jwtAuth, async (req, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid submission payload", details: parsed.error.flatten() });
    return;
  }

  const problem = await dataStore.getProblemById(parsed.data.problemId);
  if (!problem) {
    res.status(404).json({ error: "Problem not found" });
    return;
  }

  let roomId: string | null = null;
  if (parsed.data.roomCode) {
    const room = await dataStore.getRoomByCode(parsed.data.roomCode);
    roomId = room?.id ?? null;
  }

  const onlyVisible = parsed.data.mode === "run";
  const relevantCount = onlyVisible
    ? problem.testCases.filter((tc) => !tc.isHidden).length || problem.testCases.length
    : problem.testCases.length;

  const submission = await dataStore.createSubmission({
    roomId,
    userId: req.user!.userId,
    problemId: problem.id,
    language: parsed.data.language,
    sourceCode: parsed.data.sourceCode,
    explanation: parsed.data.explanation ?? null,
    totalCount: relevantCount,
  });

  await enqueueSubmission({
    submissionId: submission.id,
    problemId: problem.id,
    roomCode: parsed.data.roomCode,
    language: parsed.data.language,
    sourceCode: parsed.data.sourceCode,
    onlyVisible,
    enqueuedAt: Date.now(),
  });

  res.status(202).json({ submission });
});

export default router;

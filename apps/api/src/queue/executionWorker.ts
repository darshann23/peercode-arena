import { dataStore } from "../lib/dataStore";
import { executeSubmissionInSandbox } from "../services/judge0Client";
import { emitSubmissionUpdate } from "../sockets/roomHandler";

export interface SubmissionJobPayload {
  submissionId: string;
  problemId: string;
  roomCode?: string | null;
  language: string;
  sourceCode: string;
  onlyVisible?: boolean;
  enqueuedAt: number;
}

function normalizeTokens(code: string): string[] {
  return code
    .replace(/\/\/.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .trim()
    .split(/[^a-zA-Z0-9_]+/)
    .filter(Boolean);
}

async function detectSimilarityFlag(
  submissionId: string,
  problemId: string,
  userId: string,
  sourceCode: string
): Promise<string | null> {
  const existing = await dataStore.listSubmissions({ problemId });
  const targetTokens = new Set(normalizeTokens(sourceCode));
  if (targetTokens.size < 12) return null;

  for (const prev of existing) {
    if (prev.id === submissionId || prev.userId === userId) continue;
    const prevTokens = new Set(normalizeTokens(prev.sourceCode));
    let intersection = 0;
    for (const t of targetTokens) {
      if (prevTokens.has(t)) intersection++;
    }
    const union = new Set([...targetTokens, ...prevTokens]).size;
    const jaccard = union > 0 ? intersection / union : 0;
    if (jaccard >= 0.88) {
      return `High token similarity (${Math.round(jaccard * 100)}%) with submission ${prev.id.slice(0, 8)}`;
    }
  }
  return null;
}

export async function processExecutionJob(payload: SubmissionJobPayload): Promise<void> {
  const queueLatencyMs = Math.max(8, Date.now() - payload.enqueuedAt);

  // Transition: QUEUED -> RUNNING
  await dataStore.updateSubmission(payload.submissionId, {
    status: "RUNNING",
    queueLatencyMs,
  });

  emitSubmissionUpdate({
    roomCode: payload.roomCode,
    submissionId: payload.submissionId,
    status: "RUNNING",
    queueLatencyMs,
  });

  // Small realistic async tick so clients observe QUEUED -> RUNNING -> VERDICT cleanly
  await new Promise((resolve) => setTimeout(resolve, 250));

  const problem = await dataStore.getProblemById(payload.problemId);
  if (!problem) {
    await dataStore.updateSubmission(payload.submissionId, { status: "ERROR" });
    emitSubmissionUpdate({
      roomCode: payload.roomCode,
      submissionId: payload.submissionId,
      status: "ERROR",
    });
    return;
  }

  const summary = await executeSubmissionInSandbox({
    sourceCode: payload.sourceCode,
    language: payload.language,
    testCases: problem.testCases,
    onlyVisible: payload.onlyVisible,
  });

  const currentSub = await dataStore.getSubmissionById(payload.submissionId);
  const flaggedReason = currentSub
    ? await detectSimilarityFlag(
        payload.submissionId,
        payload.problemId,
        currentSub.userId,
        payload.sourceCode
      )
    : null;

  await dataStore.updateSubmission(payload.submissionId, {
    status: summary.status,
    runtimeMs: summary.runtimeMs,
    memoryKb: summary.memoryKb,
    queueLatencyMs,
    passedCount: summary.passedCount,
    totalCount: summary.totalCount,
    testResults: summary.results,
    flaggedReason,
  });

  emitSubmissionUpdate({
    roomCode: payload.roomCode,
    submissionId: payload.submissionId,
    status: summary.status,
    runtimeMs: summary.runtimeMs,
    memoryKb: summary.memoryKb,
    queueLatencyMs,
    passedCount: summary.passedCount,
    totalCount: summary.totalCount,
    testResults: summary.results,
    flaggedReason,
  });
}

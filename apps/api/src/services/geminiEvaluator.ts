import { env } from "../config/env";
import { AIScorecard } from "../types/domain";

interface EvaluateParams {
  problemTitle: string;
  problemStatement: string;
  language: string;
  sourceCode: string;
  explanation?: string | null;
  status?: string;
}

const SCORECARD_SCHEMA = {
  type: "OBJECT",
  properties: {
    overallScore: { type: "INTEGER" },
    timeComplexity: { type: "STRING" },
    spaceComplexity: { type: "STRING" },
    readabilityScore: { type: "INTEGER" },
    edgeCasesCovered: { type: "ARRAY", items: { type: "STRING" } },
    missedEdgeCases: { type: "ARRAY", items: { type: "STRING" } },
    optimizationTips: { type: "ARRAY", items: { type: "STRING" } },
    followUpQuestions: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: [
    "overallScore",
    "timeComplexity",
    "spaceComplexity",
    "readabilityScore",
    "edgeCasesCovered",
    "missedEdgeCases",
    "optimizationTips",
    "followUpQuestions",
  ],
};

function deterministicFallbackEvaluation(params: EvaluateParams): AIScorecard {
  const code = params.sourceCode;
  const lines = code.split("\n").filter((l) => l.trim().length > 0);
  const nestedLoops = (code.match(/for\s*\(|while\s*\(/g) || []).length >= 2;
  const usesHash = /Map|Set|dict|unordered_map|HashMap|\{\}/.test(code);
  const usesBinarySearch = />>\s*1|bisect|lower_bound|mid\s*=/.test(code);
  const usesStackOrQueue = /stack|queue|deque|push|pop|shift/i.test(code);
  const hasNullGuards = /!.*\.length|len\(.*\)\s*==\s*0|isEmpty|null|undefined|r\s*<\s*0/.test(code);
  const hasCommentsOrDocs = /\/\*\*|\/\/|#/.test(code);

  let timeComplexity = "O(n)";
  if (usesBinarySearch) timeComplexity = "O(n log n)";
  else if (nestedLoops && !usesHash && !usesStackOrQueue) timeComplexity = "O(n^2)";

  const spaceComplexity = usesHash || usesStackOrQueue ? "O(n)" : "O(1)";
  const readabilityScore = Math.min(10, Math.max(5, 6 + (hasCommentsOrDocs ? 2 : 0) + (lines.length >= 6 ? 1 : 0)));

  let baseScore = params.status === "ACCEPTED" ? 86 : params.status === "TLE" ? 66 : 74;
  if (hasNullGuards) baseScore += 4;
  if (params.explanation && params.explanation.trim().length > 20) baseScore += 4;
  const overallScore = Math.min(98, baseScore);

  const edgeCasesCovered = [
    hasNullGuards ? "Empty or boundary input checks present" : "Standard valid input execution path",
    usesHash ? "Duplicate or negative key lookups handled via hash structure" : "Iterative state transitions maintained cleanly",
  ];

  const missedEdgeCases = [
    ...(hasNullGuards ? [] : ["Add explicit guard for empty arrays, null inputs, or zero-capacity edge cases"]),
    "Consider stress-testing maximum constraint limits (10^4+ elements)",
  ];

  const optimizationTips = [
    timeComplexity === "O(n^2)"
      ? "Replace the nested scan with a hash map or binary search to reduce time complexity."
      : `Current ${timeComplexity} time complexity aligns well with production interview expectations.`,
    params.explanation
      ? "Good verbal/written explanation; tie your invariants explicitly to space trade-offs."
      : "Include a 2-sentence explanation of your invariant and complexity trade-offs for higher rubric clarity.",
  ];

  const followUpQuestions = [
    `For "${params.problemTitle}", how would your ${languageLabel(params.language)} solution adapt if data arrived as an unbounded stream rather than an in-memory collection?`,
    `If memory became severely constrained (requiring ${spaceComplexity === "O(n)" ? "O(1)" : "sub-linear"} auxiliary space), what algorithmic trade-off would you propose?`,
  ];

  return {
    overallScore,
    timeComplexity,
    spaceComplexity,
    readabilityScore,
    edgeCasesCovered,
    missedEdgeCases,
    optimizationTips,
    followUpQuestions,
  };
}

function languageLabel(lang: string): string {
  if (lang === "cpp") return "C++";
  if (lang === "sql") return "SQL";
  return lang.charAt(0).toUpperCase() + lang.slice(1);
}

export async function evaluateWithGemini(params: EvaluateParams): Promise<{
  scorecard: AIScorecard;
  provider: "gemini" | "heuristic-fallback";
}> {
  if (!env.GEMINI_API_KEY) {
    return {
      scorecard: deterministicFallbackEvaluation(params),
      provider: "heuristic-fallback",
    };
  }

  try {
    const prompt = `You are a senior FAANG staff software engineer conducting a technical coding interview evaluation.
Analyze the problem statement, the candidate's ${params.language} source code, and their explanation.
Return a strict JSON scorecard assessing correctness, Time/Space Big-O complexity, readability (0-10), edge cases covered/missed, actionable optimization tips, and 2 insightful follow-up interview questions.

Problem: ${params.problemTitle}
Statement:
${params.problemStatement}

Execution Verdict: ${params.status ?? "NOT_RUN"}

Candidate Explanation:
${params.explanation || "(No written explanation provided)"}

Source Code (${params.language}):
\`\`\`${params.language}
${params.sourceCode}
\`\`\``;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
      env.GEMINI_API_KEY
    )}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: SCORECARD_SCHEMA,
        },
      }),
    });

    if (!response.ok) {
      console.warn(`[Gemini] API returned ${response.status}; using fallback evaluator.`);
      return {
        scorecard: deterministicFallbackEvaluation(params),
        provider: "heuristic-fallback",
      };
    }

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return {
        scorecard: deterministicFallbackEvaluation(params),
        provider: "heuristic-fallback",
      };
    }

    const parsed = JSON.parse(rawText) as AIScorecard;
    return {
      scorecard: {
        overallScore: Math.max(0, Math.min(100, Number(parsed.overallScore) || 80)),
        timeComplexity: parsed.timeComplexity || "O(n)",
        spaceComplexity: parsed.spaceComplexity || "O(n)",
        readabilityScore: Math.max(0, Math.min(10, Number(parsed.readabilityScore) || 8)),
        edgeCasesCovered: Array.isArray(parsed.edgeCasesCovered) ? parsed.edgeCasesCovered : [],
        missedEdgeCases: Array.isArray(parsed.missedEdgeCases) ? parsed.missedEdgeCases : [],
        optimizationTips: Array.isArray(parsed.optimizationTips) ? parsed.optimizationTips : [],
        followUpQuestions: Array.isArray(parsed.followUpQuestions)
          ? parsed.followUpQuestions.slice(0, 2)
          : [],
      },
      provider: "gemini",
    };
  } catch (err) {
    console.warn("[Gemini] Evaluation failed, falling back:", err);
    return {
      scorecard: deterministicFallbackEvaluation(params),
      provider: "heuristic-fallback",
    };
  }
}

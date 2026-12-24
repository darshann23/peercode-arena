export type Role = "CANDIDATE" | "INTERVIEWER" | "ADMIN";
export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type RoomStatus = "SCHEDULED" | "ACTIVE" | "COMPLETED";
export type SubmissionStatus =
  | "QUEUED"
  | "RUNNING"
  | "ACCEPTED"
  | "WRONG_ANSWER"
  | "TLE"
  | "ERROR";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  avatarColor?: string | null;
}

export interface TestCase {
  id: string;
  problemId: string;
  inputData: string;
  expectedOut: string;
  isHidden: boolean;
  explanation?: string | null;
}

export interface Problem {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  topicTags: string[];
  statementMd: string;
  starterCode: Record<string, string>;
  testCases: TestCase[];
}

export interface Room {
  id: string;
  roomCode: string;
  title: string | null;
  problemId: string;
  candidateId: string | null;
  interviewerId: string | null;
  status: RoomStatus;
  language: string;
  scheduledFor: string | null;
  notes: string | null;
  startedAt: string;
  endedAt: string | null;
  problem?: Problem;
  candidate?: User | null;
  interviewer?: User | null;
}

export interface TestCaseResult {
  testCaseId: string;
  index: number;
  isHidden: boolean;
  passed: boolean;
  input: string;
  expected: string;
  actual: string;
  runtimeMs: number;
  error?: string;
}

export interface AIScorecard {
  overallScore: number;
  timeComplexity: string;
  spaceComplexity: string;
  readabilityScore: number;
  edgeCasesCovered: string[];
  missedEdgeCases: string[];
  optimizationTips: string[];
  followUpQuestions: string[];
}

export interface Submission {
  id: string;
  roomId: string | null;
  userId: string;
  problemId: string;
  language: string;
  sourceCode: string;
  explanation?: string | null;
  status: SubmissionStatus;
  runtimeMs: number | null;
  memoryKb: number | null;
  queueLatencyMs: number | null;
  passedCount: number;
  totalCount: number;
  testResults: TestCaseResult[] | null;
  aiScorecard: AIScorecard | null;
  flaggedReason: string | null;
  createdAt: string;
  user?: { id: string; fullName: string; email: string; role: Role };
  problem?: { id: string; title: string; slug: string; difficulty: Difficulty; topicTags: string[] };
}

export interface Rubric {
  id: string;
  roomId: string;
  interviewerId: string;
  problemSolving: number;
  codeQuality: number;
  communication: number;
  complexity: number;
  recommendation: "STRONG_HIRE" | "HIRE" | "LEAN_NO" | "NO_HIRE";
  feedbackNotes: string;
  codeAnnotations?: Array<{ line: number; comment: string }> | null;
  createdAt: string;
  interviewer?: { id: string; fullName: string; email: string };
  room?: { id: string; roomCode: string; title: string | null };
}

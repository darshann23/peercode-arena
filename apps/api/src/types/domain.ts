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

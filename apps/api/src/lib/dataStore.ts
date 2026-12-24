import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { env } from "../config/env";
import {
  SEED_PROBLEMS,
  SEED_ROOMS,
  SEED_RUBRICS,
  SEED_SUBMISSIONS,
  SEED_USERS,
} from "../data/seedData";
import {
  AIScorecard,
  Difficulty,
  Role,
  RoomStatus,
  SubmissionStatus,
  TestCaseResult,
} from "../types/domain";

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: Role;
  avatarColor: string | null;
  createdAt: Date;
}

export interface TestCaseRecord {
  id: string;
  problemId: string;
  inputData: string;
  expectedOut: string;
  isHidden: boolean;
  explanation: string | null;
}

export interface ProblemRecord {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  topicTags: string[];
  statementMd: string;
  starterCode: Record<string, string>;
  createdById: string | null;
  createdAt: Date;
  testCases: TestCaseRecord[];
}

export interface RoomRecord {
  id: string;
  roomCode: string;
  title: string | null;
  problemId: string;
  candidateId: string | null;
  interviewerId: string | null;
  status: RoomStatus;
  language: string;
  scheduledFor: Date | null;
  notes: string | null;
  startedAt: Date;
  endedAt: Date | null;
  problem?: ProblemRecord;
  candidate?: { id: string; fullName: string; email: string; role: Role; avatarColor: string | null } | null;
  interviewer?: { id: string; fullName: string; email: string; role: Role; avatarColor: string | null } | null;
}

export interface SubmissionRecord {
  id: string;
  roomId: string | null;
  userId: string;
  problemId: string;
  language: string;
  sourceCode: string;
  explanation: string | null;
  status: SubmissionStatus;
  runtimeMs: number | null;
  memoryKb: number | null;
  queueLatencyMs: number | null;
  passedCount: number;
  totalCount: number;
  testResults: TestCaseResult[] | null;
  aiScorecard: AIScorecard | null;
  flaggedReason: string | null;
  createdAt: Date;
  user?: { id: string; fullName: string; email: string; role: Role };
  problem?: { id: string; title: string; slug: string; difficulty: Difficulty; topicTags: string[] };
}

export interface RubricRecord {
  id: string;
  roomId: string;
  interviewerId: string;
  problemSolving: number;
  codeQuality: number;
  communication: number;
  complexity: number;
  recommendation: string;
  feedbackNotes: string;
  codeAnnotations: Array<{ line: number; comment: string }> | null;
  createdAt: Date;
  interviewer?: { id: string; fullName: string; email: string };
  room?: { id: string; roomCode: string; title: string | null };
}

class DataStore {
  private prisma: PrismaClient | null = null;
  public useMemory = true;
  private initialized = false;

  // In-memory tables (used seamlessly if PostgreSQL is unavailable)
  private users: UserRecord[] = [];
  private problems: ProblemRecord[] = [];
  private rooms: RoomRecord[] = [];
  private submissions: SubmissionRecord[] = [];
  private rubrics: RubricRecord[] = [];

  async init(): Promise<void> {
    if (this.initialized) return;

    if (env.DATABASE_URL) {
      try {
        const client = new PrismaClient();
        await client.$connect();
        await client.$queryRaw`SELECT 1`;
        this.prisma = client;
        this.useMemory = false;
        this.initialized = true;
        console.log("[DB] Connected to PostgreSQL via Prisma.");
        return;
      } catch (err) {
        if (env.STRICT_DB) {
          throw err;
        }
        console.warn("[DB] PostgreSQL unreachable — booting seeded in-memory store for out-of-the-box mode.");
      }
    } else {
      console.log("[DB] DATABASE_URL not set — booting seeded in-memory store.");
    }

    this.seedMemory();
    this.useMemory = true;
    this.initialized = true;
  }

  private seedMemory(): void {
    const defaultHash = bcrypt.hashSync("Password123!", 8);
    this.users = SEED_USERS.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      passwordHash: defaultHash,
      role: u.role,
      avatarColor: u.avatarColor,
      createdAt: new Date(),
    }));

    this.problems = SEED_PROBLEMS.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      difficulty: p.difficulty,
      topicTags: p.topicTags,
      statementMd: p.statementMd,
      starterCode: p.starterCode,
      createdById: SEED_USERS[1].id,
      createdAt: new Date(),
      testCases: p.testCases.map((tc) => ({
        id: tc.id,
        problemId: p.id,
        inputData: tc.inputData,
        expectedOut: tc.expectedOut,
        isHidden: tc.isHidden,
        explanation: tc.explanation ?? null,
      })),
    }));

    this.rooms = SEED_ROOMS.map((r) => ({
      id: r.id,
      roomCode: r.roomCode,
      title: r.title,
      problemId: r.problemId,
      candidateId: r.candidateId,
      interviewerId: r.interviewerId,
      status: r.status,
      language: r.language,
      scheduledFor: new Date(r.scheduledFor),
      notes: r.notes,
      startedAt: new Date(),
      endedAt: r.status === "COMPLETED" ? new Date() : null,
    }));

    this.submissions = SEED_SUBMISSIONS.map((s) => ({
      id: s.id,
      roomId: s.roomId,
      userId: s.userId,
      problemId: s.problemId,
      language: s.language,
      sourceCode: s.sourceCode,
      explanation: s.explanation,
      status: s.status,
      runtimeMs: s.runtimeMs,
      memoryKb: s.memoryKb,
      queueLatencyMs: s.queueLatencyMs,
      passedCount: s.passedCount,
      totalCount: s.totalCount,
      testResults: null,
      aiScorecard: s.aiScorecard,
      flaggedReason: s.flaggedReason,
      createdAt: new Date(s.createdAt),
    }));

    this.rubrics = SEED_RUBRICS.map((rb) => ({
      id: rb.id,
      roomId: rb.roomId,
      interviewerId: rb.interviewerId,
      problemSolving: rb.problemSolving,
      codeQuality: rb.codeQuality,
      communication: rb.communication,
      complexity: rb.complexity,
      recommendation: rb.recommendation,
      feedbackNotes: rb.feedbackNotes,
      codeAnnotations: rb.codeAnnotations,
      createdAt: new Date(rb.createdAt),
    }));
  }

  private hydrateRoom(r: RoomRecord): RoomRecord {
    const problem = this.problems.find((p) => p.id === r.problemId);
    const cand = this.users.find((u) => u.id === r.candidateId);
    const intr = this.users.find((u) => u.id === r.interviewerId);
    return {
      ...r,
      problem,
      candidate: cand
        ? { id: cand.id, fullName: cand.fullName, email: cand.email, role: cand.role, avatarColor: cand.avatarColor }
        : null,
      interviewer: intr
        ? { id: intr.id, fullName: intr.fullName, email: intr.email, role: intr.role, avatarColor: intr.avatarColor }
        : null,
    };
  }

  private hydrateSubmission(s: SubmissionRecord): SubmissionRecord {
    const user = this.users.find((u) => u.id === s.userId);
    const prob = this.problems.find((p) => p.id === s.problemId);
    return {
      ...s,
      user: user ? { id: user.id, fullName: user.fullName, email: user.email, role: user.role } : undefined,
      problem: prob
        ? { id: prob.id, title: prob.title, slug: prob.slug, difficulty: prob.difficulty, topicTags: prob.topicTags }
        : undefined,
    };
  }

  // ---- USERS ----
  async findUserByEmail(email: string): Promise<UserRecord | null> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.user.findUnique({ where: { email } })) as UserRecord | null;
    }
    return this.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.user.findUnique({ where: { id } })) as UserRecord | null;
    }
    return this.users.find((u) => u.id === id) ?? null;
  }

  async createUser(input: { fullName: string; email: string; passwordHash: string; role: Role }): Promise<UserRecord> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.user.create({
        data: {
          fullName: input.fullName,
          email: input.email,
          passwordHash: input.passwordHash,
          role: input.role,
          avatarColor: input.role === "INTERVIEWER" ? "#10B981" : input.role === "ADMIN" ? "#F59E0B" : "#6366F1",
        },
      })) as UserRecord;
    }
    const user: UserRecord = {
      id: crypto.randomUUID(),
      fullName: input.fullName,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      avatarColor: input.role === "INTERVIEWER" ? "#10B981" : input.role === "ADMIN" ? "#F59E0B" : "#6366F1",
      createdAt: new Date(),
    };
    this.users.push(user);
    return user;
  }

  async listUsers(): Promise<Omit<UserRecord, "passwordHash">[]> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.user.findMany({
        select: { id: true, fullName: true, email: true, role: true, avatarColor: true, createdAt: true },
      })) as Omit<UserRecord, "passwordHash">[];
    }
    return this.users.map(({ passwordHash: _pw, ...rest }) => rest);
  }

  // ---- PROBLEMS ----
  async listProblems(filter?: { difficulty?: string; topic?: string; search?: string }): Promise<ProblemRecord[]> {
    if (!this.useMemory && this.prisma) {
      const list = (await this.prisma.problem.findMany({
        include: { testCases: true },
        orderBy: { createdAt: "asc" },
      })) as unknown as ProblemRecord[];
      return this.filterProblems(list, filter);
    }
    return this.filterProblems(this.problems, filter);
  }

  private filterProblems(list: ProblemRecord[], filter?: { difficulty?: string; topic?: string; search?: string }) {
    return list.filter((p) => {
      if (filter?.difficulty && filter.difficulty !== "ALL" && p.difficulty !== filter.difficulty) return false;
      if (filter?.topic && filter.topic !== "ALL" && !p.topicTags.some((t) => t.toLowerCase() === filter.topic!.toLowerCase())) {
        return false;
      }
      if (filter?.search) {
        const q = filter.search.toLowerCase();
        if (!p.title.toLowerCase().includes(q) && !p.topicTags.some((t) => t.toLowerCase().includes(q))) return false;
      }
      return true;
    });
  }

  async getProblemById(id: string): Promise<ProblemRecord | null> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.problem.findUnique({
        where: { id },
        include: { testCases: true },
      })) as unknown as ProblemRecord | null;
    }
    return this.problems.find((p) => p.id === id || p.slug === id) ?? null;
  }

  async createProblem(input: {
    title: string;
    difficulty: Difficulty;
    topicTags: string[];
    statementMd: string;
    starterCode: Record<string, string>;
    createdById: string;
    testCases: Array<{ inputData: string; expectedOut: string; isHidden: boolean; explanation?: string }>;
  }): Promise<ProblemRecord> {
    const slugBase = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const slug = `${slugBase}-${Math.floor(100 + Math.random() * 900)}`;

    if (!this.useMemory && this.prisma) {
      return (await this.prisma.problem.create({
        data: {
          slug,
          title: input.title,
          difficulty: input.difficulty,
          topicTags: input.topicTags,
          statementMd: input.statementMd,
          starterCode: input.starterCode,
          createdById: input.createdById,
          testCases: {
            create: input.testCases.map((tc) => ({
              inputData: tc.inputData,
              expectedOut: tc.expectedOut,
              isHidden: tc.isHidden,
              explanation: tc.explanation ?? null,
            })),
          },
        },
        include: { testCases: true },
      })) as unknown as ProblemRecord;
    }

    const id = crypto.randomUUID();
    const record: ProblemRecord = {
      id,
      slug,
      title: input.title,
      difficulty: input.difficulty,
      topicTags: input.topicTags,
      statementMd: input.statementMd,
      starterCode: input.starterCode,
      createdById: input.createdById,
      createdAt: new Date(),
      testCases: input.testCases.map((tc) => ({
        id: crypto.randomUUID(),
        problemId: id,
        inputData: tc.inputData,
        expectedOut: tc.expectedOut,
        isHidden: tc.isHidden,
        explanation: tc.explanation ?? null,
      })),
    };
    this.problems.unshift(record);
    return record;
  }

  async deleteProblem(id: string): Promise<boolean> {
    if (!this.useMemory && this.prisma) {
      await this.prisma.problem.delete({ where: { id } });
      return true;
    }
    const idx = this.problems.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    this.problems.splice(idx, 1);
    return true;
  }

  // ---- ROOMS ----
  async listRooms(): Promise<RoomRecord[]> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.room.findMany({
        include: {
          problem: { include: { testCases: true } },
          candidate: { select: { id: true, fullName: true, email: true, role: true, avatarColor: true } },
          interviewer: { select: { id: true, fullName: true, email: true, role: true, avatarColor: true } },
        },
        orderBy: { startedAt: "desc" },
      })) as unknown as RoomRecord[];
    }
    return this.rooms.map((r) => this.hydrateRoom(r));
  }

  async getRoomByCode(roomCode: string): Promise<RoomRecord | null> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.room.findUnique({
        where: { roomCode: roomCode.toUpperCase() },
        include: {
          problem: { include: { testCases: true } },
          candidate: { select: { id: true, fullName: true, email: true, role: true, avatarColor: true } },
          interviewer: { select: { id: true, fullName: true, email: true, role: true, avatarColor: true } },
        },
      })) as unknown as RoomRecord | null;
    }
    const found = this.rooms.find((r) => r.roomCode.toUpperCase() === roomCode.toUpperCase());
    return found ? this.hydrateRoom(found) : null;
  }

  async createRoom(input: {
    title?: string;
    problemId: string;
    candidateId?: string | null;
    interviewerId?: string | null;
    language?: string;
    status?: RoomStatus;
    scheduledFor?: string | null;
  }): Promise<RoomRecord> {
    const code = `ROOM-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.room.create({
        data: {
          roomCode: code,
          title: input.title ?? "Live Collaborative Coding Session",
          problemId: input.problemId,
          candidateId: input.candidateId ?? null,
          interviewerId: input.interviewerId ?? null,
          status: input.status ?? "ACTIVE",
          language: input.language ?? "javascript",
          scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : new Date(),
        },
        include: {
          problem: { include: { testCases: true } },
          candidate: { select: { id: true, fullName: true, email: true, role: true, avatarColor: true } },
          interviewer: { select: { id: true, fullName: true, email: true, role: true, avatarColor: true } },
        },
      })) as unknown as RoomRecord;
    }

    const room: RoomRecord = {
      id: crypto.randomUUID(),
      roomCode: code,
      title: input.title ?? "Live Collaborative Coding Session",
      problemId: input.problemId,
      candidateId: input.candidateId ?? null,
      interviewerId: input.interviewerId ?? null,
      status: input.status ?? "ACTIVE",
      language: input.language ?? "javascript",
      scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : new Date(),
      notes: null,
      startedAt: new Date(),
      endedAt: null,
    };
    this.rooms.unshift(room);
    return this.hydrateRoom(room);
  }

  async updateRoom(roomCode: string, patch: { status?: RoomStatus; notes?: string; language?: string; problemId?: string }): Promise<RoomRecord | null> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.room.update({
        where: { roomCode: roomCode.toUpperCase() },
        data: {
          ...patch,
          endedAt: patch.status === "COMPLETED" ? new Date() : undefined,
        },
        include: {
          problem: { include: { testCases: true } },
          candidate: { select: { id: true, fullName: true, email: true, role: true, avatarColor: true } },
          interviewer: { select: { id: true, fullName: true, email: true, role: true, avatarColor: true } },
        },
      })) as unknown as RoomRecord;
    }

    const room = this.rooms.find((r) => r.roomCode.toUpperCase() === roomCode.toUpperCase());
    if (!room) return null;
    if (patch.status) {
      room.status = patch.status;
      if (patch.status === "COMPLETED") room.endedAt = new Date();
    }
    if (patch.notes !== undefined) room.notes = patch.notes;
    if (patch.language) room.language = patch.language;
    if (patch.problemId) room.problemId = patch.problemId;
    return this.hydrateRoom(room);
  }

  // ---- SUBMISSIONS ----
  async listSubmissions(filter?: { userId?: string; problemId?: string; roomId?: string }): Promise<SubmissionRecord[]> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.submission.findMany({
        where: {
          userId: filter?.userId,
          problemId: filter?.problemId,
          roomId: filter?.roomId,
        },
        include: {
          user: { select: { id: true, fullName: true, email: true, role: true } },
          problem: { select: { id: true, title: true, slug: true, difficulty: true, topicTags: true } },
        },
        orderBy: { createdAt: "desc" },
      })) as unknown as SubmissionRecord[];
    }
    return this.submissions
      .filter((s) => {
        if (filter?.userId && s.userId !== filter.userId) return false;
        if (filter?.problemId && s.problemId !== filter.problemId) return false;
        if (filter?.roomId && s.roomId !== filter.roomId) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((s) => this.hydrateSubmission(s));
  }

  async getSubmissionById(id: string): Promise<SubmissionRecord | null> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.submission.findUnique({
        where: { id },
        include: {
          user: { select: { id: true, fullName: true, email: true, role: true } },
          problem: { select: { id: true, title: true, slug: true, difficulty: true, topicTags: true } },
        },
      })) as unknown as SubmissionRecord | null;
    }
    const found = this.submissions.find((s) => s.id === id);
    return found ? this.hydrateSubmission(found) : null;
  }

  async createSubmission(input: {
    roomId?: string | null;
    userId: string;
    problemId: string;
    language: string;
    sourceCode: string;
    explanation?: string | null;
    totalCount: number;
  }): Promise<SubmissionRecord> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.submission.create({
        data: {
          roomId: input.roomId ?? null,
          userId: input.userId,
          problemId: input.problemId,
          language: input.language,
          sourceCode: input.sourceCode,
          explanation: input.explanation ?? null,
          status: "QUEUED",
          totalCount: input.totalCount,
        },
        include: {
          user: { select: { id: true, fullName: true, email: true, role: true } },
          problem: { select: { id: true, title: true, slug: true, difficulty: true, topicTags: true } },
        },
      })) as unknown as SubmissionRecord;
    }

    const sub: SubmissionRecord = {
      id: crypto.randomUUID(),
      roomId: input.roomId ?? null,
      userId: input.userId,
      problemId: input.problemId,
      language: input.language,
      sourceCode: input.sourceCode,
      explanation: input.explanation ?? null,
      status: "QUEUED",
      runtimeMs: null,
      memoryKb: null,
      queueLatencyMs: null,
      passedCount: 0,
      totalCount: input.totalCount,
      testResults: null,
      aiScorecard: null,
      flaggedReason: null,
      createdAt: new Date(),
    };
    this.submissions.unshift(sub);
    return this.hydrateSubmission(sub);
  }

  async updateSubmission(
    id: string,
    patch: Partial<{
      status: SubmissionStatus;
      runtimeMs: number | null;
      memoryKb: number | null;
      queueLatencyMs: number | null;
      passedCount: number;
      totalCount: number;
      testResults: TestCaseResult[] | null;
      aiScorecard: AIScorecard | null;
      flaggedReason: string | null;
    }>
  ): Promise<SubmissionRecord | null> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.submission.update({
        where: { id },
        data: {
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.runtimeMs !== undefined ? { runtimeMs: patch.runtimeMs } : {}),
          ...(patch.memoryKb !== undefined ? { memoryKb: patch.memoryKb } : {}),
          ...(patch.queueLatencyMs !== undefined ? { queueLatencyMs: patch.queueLatencyMs } : {}),
          ...(patch.passedCount !== undefined ? { passedCount: patch.passedCount } : {}),
          ...(patch.totalCount !== undefined ? { totalCount: patch.totalCount } : {}),
          ...(patch.testResults !== undefined ? { testResults: patch.testResults as unknown as object } : {}),
          ...(patch.aiScorecard !== undefined ? { aiScorecard: patch.aiScorecard as unknown as object } : {}),
          ...(patch.flaggedReason !== undefined ? { flaggedReason: patch.flaggedReason } : {}),
        },
        include: {
          user: { select: { id: true, fullName: true, email: true, role: true } },
          problem: { select: { id: true, title: true, slug: true, difficulty: true, topicTags: true } },
        },
      })) as unknown as SubmissionRecord;
    }

    const sub = this.submissions.find((s) => s.id === id);
    if (!sub) return null;
    Object.assign(sub, patch);
    return this.hydrateSubmission(sub);
  }

  // ---- RUBRICS ----
  async listRubrics(filter?: { roomId?: string }): Promise<RubricRecord[]> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.rubric.findMany({
        where: { roomId: filter?.roomId },
        include: {
          interviewer: { select: { id: true, fullName: true, email: true } },
          room: { select: { id: true, roomCode: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
      })) as unknown as RubricRecord[];
    }
    return this.rubrics
      .filter((rb) => (!filter?.roomId ? true : rb.roomId === filter.roomId))
      .map((rb) => {
        const intr = this.users.find((u) => u.id === rb.interviewerId);
        const rm = this.rooms.find((r) => r.id === rb.roomId);
        return {
          ...rb,
          interviewer: intr ? { id: intr.id, fullName: intr.fullName, email: intr.email } : undefined,
          room: rm ? { id: rm.id, roomCode: rm.roomCode, title: rm.title } : undefined,
        };
      });
  }

  async createRubric(input: {
    roomId: string;
    interviewerId: string;
    problemSolving: number;
    codeQuality: number;
    communication: number;
    complexity: number;
    recommendation: string;
    feedbackNotes: string;
    codeAnnotations?: Array<{ line: number; comment: string }>;
  }): Promise<RubricRecord> {
    if (!this.useMemory && this.prisma) {
      return (await this.prisma.rubric.create({
        data: {
          roomId: input.roomId,
          interviewerId: input.interviewerId,
          problemSolving: input.problemSolving,
          codeQuality: input.codeQuality,
          communication: input.communication,
          complexity: input.complexity,
          recommendation: input.recommendation,
          feedbackNotes: input.feedbackNotes,
          codeAnnotations: input.codeAnnotations ?? [],
        },
        include: {
          interviewer: { select: { id: true, fullName: true, email: true } },
          room: { select: { id: true, roomCode: true, title: true } },
        },
      })) as unknown as RubricRecord;
    }
    const rb: RubricRecord = {
      id: crypto.randomUUID(),
      roomId: input.roomId,
      interviewerId: input.interviewerId,
      problemSolving: input.problemSolving,
      codeQuality: input.codeQuality,
      communication: input.communication,
      complexity: input.complexity,
      recommendation: input.recommendation,
      feedbackNotes: input.feedbackNotes,
      codeAnnotations: input.codeAnnotations ?? [],
      createdAt: new Date(),
    };
    this.rubrics.unshift(rb);
    const intr = this.users.find((u) => u.id === rb.interviewerId);
    const rm = this.rooms.find((r) => r.id === rb.roomId);
    return {
      ...rb,
      interviewer: intr ? { id: intr.id, fullName: intr.fullName, email: intr.email } : undefined,
      room: rm ? { id: rm.id, roomCode: rm.roomCode, title: rm.title } : undefined,
    };
  }
}

export const dataStore = new DataStore();

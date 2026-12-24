import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  SEED_USERS,
  SEED_PROBLEMS,
  SEED_ROOMS,
  SEED_SUBMISSIONS,
  SEED_RUBRICS,
} from "../src/data/seedData";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding PeerCode Arena PostgreSQL database...");

  for (const user of SEED_USERS) {
    const passwordHash = await bcrypt.hash(user.passwordPlain, 10);
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        fullName: user.fullName,
        role: user.role,
        avatarColor: user.avatarColor,
      },
      create: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        passwordHash,
        role: user.role,
        avatarColor: user.avatarColor,
      },
    });
  }

  for (const prob of SEED_PROBLEMS) {
    await prisma.problem.upsert({
      where: { slug: prob.slug },
      update: {
        title: prob.title,
        difficulty: prob.difficulty,
        topicTags: prob.topicTags,
        statementMd: prob.statementMd,
        starterCode: prob.starterCode,
      },
      create: {
        id: prob.id,
        slug: prob.slug,
        title: prob.title,
        difficulty: prob.difficulty,
        topicTags: prob.topicTags,
        statementMd: prob.statementMd,
        starterCode: prob.starterCode,
        createdById: SEED_USERS[1].id,
      },
    });

    await prisma.testCase.deleteMany({ where: { problemId: prob.id } });
    await prisma.testCase.createMany({
      data: prob.testCases.map((tc) => ({
        problemId: prob.id,
        inputData: tc.inputData,
        expectedOut: tc.expectedOut,
        isHidden: tc.isHidden,
        explanation: tc.explanation ?? null,
      })),
    });
  }

  for (const room of SEED_ROOMS) {
    await prisma.room.upsert({
      where: { roomCode: room.roomCode },
      update: {
        title: room.title,
        status: room.status,
        notes: room.notes,
      },
      create: {
        id: room.id,
        roomCode: room.roomCode,
        title: room.title,
        problemId: room.problemId,
        candidateId: room.candidateId,
        interviewerId: room.interviewerId,
        status: room.status,
        language: room.language,
        notes: room.notes,
        scheduledFor: new Date(room.scheduledFor),
      },
    });
  }

  for (const sub of SEED_SUBMISSIONS) {
    await prisma.submission.upsert({
      where: { id: sub.id },
      update: {},
      create: {
        id: sub.id,
        roomId: sub.roomId,
        userId: sub.userId,
        problemId: sub.problemId,
        language: sub.language,
        sourceCode: sub.sourceCode,
        explanation: sub.explanation,
        status: sub.status,
        runtimeMs: sub.runtimeMs,
        memoryKb: sub.memoryKb,
        queueLatencyMs: sub.queueLatencyMs,
        passedCount: sub.passedCount,
        totalCount: sub.totalCount,
        flaggedReason: sub.flaggedReason,
        aiScorecard: sub.aiScorecard ?? undefined,
        createdAt: new Date(sub.createdAt),
      },
    });
  }

  for (const rubric of SEED_RUBRICS) {
    await prisma.rubric.upsert({
      where: { id: rubric.id },
      update: {},
      create: {
        id: rubric.id,
        roomId: rubric.roomId,
        interviewerId: rubric.interviewerId,
        problemSolving: rubric.problemSolving,
        codeQuality: rubric.codeQuality,
        communication: rubric.communication,
        complexity: rubric.complexity,
        recommendation: rubric.recommendation,
        feedbackNotes: rubric.feedbackNotes,
        codeAnnotations: rubric.codeAnnotations ?? undefined,
        createdAt: new Date(rubric.createdAt),
      },
    });
  }

  console.log("Seed completed successfully: 3 demo users, 8 problems, 3 rooms, 4 submissions.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

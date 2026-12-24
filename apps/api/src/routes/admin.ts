import { Router } from "express";
import { dataStore } from "../lib/dataStore";
import { jwtAuth } from "../middleware/jwtAuth";
import { requireRole } from "../middleware/requireRole";
import { getQueueHealth } from "../queue/submissionQueue";
import { getActiveRoomStats } from "../sockets/roomHandler";

const router = Router();

router.get("/metrics", jwtAuth, requireRole("ADMIN"), async (_req, res) => {
  const [problems, rooms, submissions, users, queue] = await Promise.all([
    dataStore.listProblems(),
    dataStore.listRooms(),
    dataStore.listSubmissions(),
    dataStore.listUsers(),
    getQueueHealth(),
  ]);

  const socketStats = getActiveRoomStats();
  const flaggedSubmissions = submissions.filter((s) => Boolean(s.flaggedReason));
  const acceptedCount = submissions.filter((s) => s.status === "ACCEPTED").length;
  const avgQueueLatencyMs =
    submissions.length > 0
      ? Math.round(
          submissions.reduce((acc, s) => acc + (s.queueLatencyMs ?? 30), 0) / submissions.length
        )
      : 0;

  const latencySeries = submissions
    .slice(0, 12)
    .reverse()
    .map((s, idx) => ({
      label: `#${idx + 1}`,
      queueLatencyMs: s.queueLatencyMs ?? 25 + idx * 3,
      runtimeMs: s.runtimeMs ?? 45,
      status: s.status,
    }));

  res.json({
    metrics: {
      totalUsers: users.length,
      totalProblems: problems.length,
      activeRooms: rooms.filter((r) => r.status === "ACTIVE").length,
      totalRooms: rooms.length,
      totalSubmissions: submissions.length,
      acceptedRate: submissions.length > 0 ? Math.round((acceptedCount / submissions.length) * 100) : 0,
      avgQueueLatencyMs,
      flaggedCount: flaggedSubmissions.length,
      dbMode: dataStore.useMemory ? "seeded-memory" : "postgresql-prisma",
      queue,
      sockets: socketStats,
    },
    latencySeries,
    flaggedSubmissions,
    recentSubmissions: submissions.slice(0, 25),
    users,
  });
});

export default router;

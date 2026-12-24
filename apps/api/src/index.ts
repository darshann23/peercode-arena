import http from "http";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import { env } from "./config/env";
import { dataStore } from "./lib/dataStore";
import { initSubmissionQueue } from "./queue/submissionQueue";
import { setupSocketHandlers } from "./sockets/roomHandler";
import authRoutes from "./routes/auth";
import problemRoutes from "./routes/problems";
import roomRoutes from "./routes/rooms";
import submissionRoutes from "./routes/submissions";
import aiRoutes from "./routes/ai";
import rubricRoutes from "./routes/rubrics";
import adminRoutes from "./routes/admin";

async function bootstrap() {
  await dataStore.init();
  await initSubmissionQueue();

  const app = express();
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",").map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: "2mb" }));

  app.get("/health", (_req, res) => {
    res.json({
      ok: true,
      service: "peercode-arena-api",
      dbMode: dataStore.useMemory ? "seeded-memory" : "postgresql-prisma",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/problems", problemRoutes);
  app.use("/api/rooms", roomRoutes);
  app.use("/api/submissions", submissionRoutes);
  app.use("/api/ai", aiRoutes);
  app.use("/api/rubrics", rubricRoutes);
  app.use("/api/admin", adminRoutes);

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: env.CORS_ORIGIN.split(",").map((s) => s.trim()),
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  setupSocketHandlers(io);

  server.listen(env.PORT, () => {
    console.log(`[API] PeerCode Arena API + Socket.io listening on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error("[API] Fatal startup error:", err);
  process.exit(1);
});

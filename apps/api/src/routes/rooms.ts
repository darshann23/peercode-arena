import { Router } from "express";
import { z } from "zod";
import { dataStore } from "../lib/dataStore";
import { jwtAuth } from "../middleware/jwtAuth";

const router = Router();

const createRoomSchema = z.object({
  title: z.string().min(2).max(160).optional(),
  problemId: z.string().min(1),
  language: z.enum(["javascript", "python", "java", "cpp", "sql"]).default("javascript"),
  status: z.enum(["SCHEDULED", "ACTIVE"]).default("ACTIVE"),
  scheduledFor: z.string().optional(),
});

const updateRoomSchema = z.object({
  status: z.enum(["SCHEDULED", "ACTIVE", "COMPLETED"]).optional(),
  notes: z.string().optional(),
  language: z.enum(["javascript", "python", "java", "cpp", "sql"]).optional(),
  problemId: z.string().optional(),
});

router.get("/", jwtAuth, async (_req, res) => {
  const rooms = await dataStore.listRooms();
  res.json({ rooms });
});

router.get("/:roomCode", jwtAuth, async (req, res) => {
  const room = await dataStore.getRoomByCode(String(req.params.roomCode));
  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }
  res.json({ room });
});

router.post("/", jwtAuth, async (req, res) => {
  const parsed = createRoomSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid room payload", details: parsed.error.flatten() });
    return;
  }
  const problem = await dataStore.getProblemById(parsed.data.problemId);
  if (!problem) {
    res.status(404).json({ error: "Problem not found" });
    return;
  }

  const room = await dataStore.createRoom({
    title: parsed.data.title,
    problemId: problem.id,
    candidateId: req.user!.role === "CANDIDATE" ? req.user!.userId : null,
    interviewerId: req.user!.role === "INTERVIEWER" ? req.user!.userId : null,
    language: parsed.data.language,
    status: parsed.data.status,
    scheduledFor: parsed.data.scheduledFor ?? null,
  });

  res.status(201).json({ room });
});

router.patch("/:roomCode", jwtAuth, async (req, res) => {
  const parsed = updateRoomSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid room update" });
    return;
  }
  const updated = await dataStore.updateRoom(String(req.params.roomCode), parsed.data);
  if (!updated) {
    res.status(404).json({ error: "Room not found" });
    return;
  }
  res.json({ room: updated });
});

export default router;

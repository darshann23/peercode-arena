import { Router } from "express";
import { z } from "zod";
import { dataStore } from "../lib/dataStore";
import { jwtAuth } from "../middleware/jwtAuth";
import { requireRole } from "../middleware/requireRole";

const router = Router();

const createRubricSchema = z.object({
  roomCode: z.string().min(1),
  problemSolving: z.number().int().min(1).max(5),
  codeQuality: z.number().int().min(1).max(5),
  communication: z.number().int().min(1).max(5),
  complexity: z.number().int().min(1).max(5),
  recommendation: z.enum(["STRONG_HIRE", "HIRE", "LEAN_NO", "NO_HIRE"]),
  feedbackNotes: z.string().min(3),
  codeAnnotations: z
    .array(z.object({ line: z.number().int().min(1), comment: z.string().min(1) }))
    .optional(),
});

router.get("/", jwtAuth, async (req, res) => {
  const { roomCode } = req.query as { roomCode?: string };
  let roomId: string | undefined;
  if (roomCode) {
    const room = await dataStore.getRoomByCode(roomCode);
    roomId = room?.id;
  }
  const rubrics = await dataStore.listRubrics({ roomId });
  res.json({ rubrics });
});

router.post("/", jwtAuth, requireRole("INTERVIEWER", "ADMIN"), async (req, res) => {
  const parsed = createRubricSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid rubric payload", details: parsed.error.flatten() });
    return;
  }

  const room = await dataStore.getRoomByCode(parsed.data.roomCode);
  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }

  const rubric = await dataStore.createRubric({
    roomId: room.id,
    interviewerId: req.user!.userId,
    problemSolving: parsed.data.problemSolving,
    codeQuality: parsed.data.codeQuality,
    communication: parsed.data.communication,
    complexity: parsed.data.complexity,
    recommendation: parsed.data.recommendation,
    feedbackNotes: parsed.data.feedbackNotes,
    codeAnnotations: parsed.data.codeAnnotations,
  });

  res.status(201).json({ rubric });
});

export default router;

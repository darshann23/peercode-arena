import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { dataStore } from "../lib/dataStore";
import { jwtAuth, signToken } from "../middleware/jwtAuth";
import { SEED_USERS } from "../data/seedData";
import { Role } from "../types/domain";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["CANDIDATE", "INTERVIEWER"]).default("CANDIDATE"),
});

const demoSchema = z.object({
  role: z.enum(["CANDIDATE", "INTERVIEWER", "ADMIN"]),
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid email or password format" });
    return;
  }
  const user = await dataStore.findUserByEmail(parsed.data.email);
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const token = signToken({
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  });
  res.json({
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      avatarColor: user.avatarColor,
    },
  });
});

router.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid registration payload", details: parsed.error.flatten() });
    return;
  }
  const existing = await dataStore.findUserByEmail(parsed.data.email);
  if (existing) {
    res.status(409).json({ error: "An account with this email already exists" });
    return;
  }
  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const user = await dataStore.createUser({
    fullName: parsed.data.fullName,
    email: parsed.data.email,
    passwordHash,
    role: parsed.data.role as Role,
  });
  const token = signToken({
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  });
  res.status(201).json({
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      avatarColor: user.avatarColor,
    },
  });
});

// One-Click Demo Login for recruiters & reviewers
router.post("/demo", async (req, res) => {
  const parsed = demoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Role must be CANDIDATE, INTERVIEWER, or ADMIN" });
    return;
  }
  const seed = SEED_USERS.find((u) => u.role === parsed.data.role);
  if (!seed) {
    res.status(404).json({ error: "Demo account not found" });
    return;
  }
  let user = await dataStore.findUserByEmail(seed.email);
  if (!user) {
    const passwordHash = await bcrypt.hash(seed.passwordPlain, 8);
    user = await dataStore.createUser({
      fullName: seed.fullName,
      email: seed.email,
      passwordHash,
      role: seed.role,
    });
  }
  const token = signToken({
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  });
  res.json({
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      avatarColor: user.avatarColor,
    },
  });
});

router.get("/me", jwtAuth, async (req, res) => {
  const user = await dataStore.findUserById(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      avatarColor: user.avatarColor,
    },
  });
});

export default router;

import test from "node:test";
import assert from "node:assert/strict";
import type { Request, Response, NextFunction } from "express";
import { jwtAuth, signToken, verifyToken, type AuthPayload } from "../src/middleware/jwtAuth";
import { requireRole } from "../src/middleware/requireRole";
import { evaluateWithGemini } from "../src/services/geminiEvaluator";

function makeMockRes() {
  const state: { statusCode: number; body: unknown } = { statusCode: 200, body: null };
  const res = {
    status(code: number) {
      state.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      state.body = payload;
      return res;
    },
  } as unknown as Response;
  return { res, state };
}

const sampleUser: AuthPayload = {
  userId: "user-test-1",
  email: "candidate@peercode.dev",
  fullName: "Test Candidate",
  role: "CANDIDATE",
};

test("signToken and verifyToken round-trip user payload", () => {
  const token = signToken(sampleUser);
  const decoded = verifyToken(token);
  assert.equal(decoded.userId, sampleUser.userId);
  assert.equal(decoded.email, sampleUser.email);
  assert.equal(decoded.role, sampleUser.role);
});

test("jwtAuth rejects missing Authorization header with 401", () => {
  const req = { headers: {} } as Request;
  const { res, state } = makeMockRes();
  let nextCalled = false;
  jwtAuth(req, res, (() => { nextCalled = true; }) as NextFunction);
  assert.equal(state.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("jwtAuth rejects invalid token with 401", () => {
  const req = { headers: { authorization: "Bearer invalid.jwt.token" } } as Request;
  const { res, state } = makeMockRes();
  let nextCalled = false;
  jwtAuth(req, res, (() => { nextCalled = true; }) as NextFunction);
  assert.equal(state.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("jwtAuth attaches decoded user and calls next for valid token", () => {
  const token = signToken(sampleUser);
  const req = { headers: { authorization: `Bearer ${token}` } } as Request;
  const { res } = makeMockRes();
  let nextCalled = false;
  jwtAuth(req, res, (() => { nextCalled = true; }) as NextFunction);
  assert.equal(nextCalled, true);
  assert.equal(req.user?.userId, sampleUser.userId);
  assert.equal(req.user?.role, "CANDIDATE");
});

test("requireRole rejects unauthenticated requests with 401", () => {
  const req = {} as Request;
  const { res, state } = makeMockRes();
  let nextCalled = false;
  requireRole("ADMIN")(req, res, (() => { nextCalled = true; }) as NextFunction);
  assert.equal(state.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("requireRole blocks unauthorized role with 403", () => {
  const req = { user: sampleUser } as Request;
  const { res, state } = makeMockRes();
  let nextCalled = false;
  requireRole("INTERVIEWER", "ADMIN")(req, res, (() => { nextCalled = true; }) as NextFunction);
  assert.equal(state.statusCode, 403);
  assert.equal(nextCalled, false);
});

test("requireRole allows matching role and invokes next", () => {
  const req = { user: { ...sampleUser, role: "ADMIN" } } as Request;
  const { res } = makeMockRes();
  let nextCalled = false;
  requireRole("INTERVIEWER", "ADMIN")(req, res, (() => { nextCalled = true; }) as NextFunction);
  assert.equal(nextCalled, true);
});

test("evaluateWithGemini returns structured heuristic scorecard when API key is absent", async () => {
  const result = await evaluateWithGemini({
    problemTitle: "Two Sum",
    problemStatement: "Find indices of two numbers adding up to target.",
    language: "javascript",
    sourceCode: "function twoSum(nums, target) { const m = new Map(); for (let i = 0; i < nums.length; i++) { if (m.has(target - nums[i])) return [m.get(target - nums[i]), i]; m.set(nums[i], i); } }",
    explanation: "Uses a hash map for O(n) single-pass lookup.",
    status: "ACCEPTED",
  });
  assert.equal(result.provider, "heuristic-fallback");
  assert.ok(result.scorecard.overallScore >= 0 && result.scorecard.overallScore <= 100);
  assert.ok(result.scorecard.readabilityScore >= 0 && result.scorecard.readabilityScore <= 10);
  assert.ok(result.scorecard.timeComplexity.length > 0);
  assert.ok(result.scorecard.spaceComplexity.length > 0);
  assert.ok(Array.isArray(result.scorecard.followUpQuestions));
  assert.ok(result.scorecard.followUpQuestions.length >= 1);
});

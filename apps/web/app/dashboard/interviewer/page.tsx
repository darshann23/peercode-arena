"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarPlus,
  CheckSquare,
  ClipboardCheck,
  Code2,
  ExternalLink,
  Plus,
  PlusCircle,
  Sliders,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { Navbar } from "@/components/Navbar";
import {
  Badge,
  Button,
  Card,
  Input,
  Skeleton,
  Textarea,
  useToast,
} from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { getDashboardPath, useAuth } from "@/lib/auth-context";
import { Problem, Room, Rubric, Submission } from "@/lib/types";

interface DraftTestCase {
  inputData: string;
  expectedOut: string;
  isHidden: boolean;
}

export default function InterviewerDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [problems, setProblems] = useState<Problem[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [rubrics, setRubrics] = useState<Rubric[]>([]);
  const [loading, setLoading] = useState(true);

  // Slide-over New Problem Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [topicsText, setTopicsText] = useState("Arrays, Hash Table");
  const [statementMd, setStatementMd] = useState(
    "### Problem Statement\n\nGiven an array of integers `nums` and an integer `k`, return the total number of subarrays whose sum equals `k`."
  );
  const [statementMode, setStatementMode] = useState<"write" | "preview">("write");
  const [starterJs, setStarterJs] = useState(
    "function subarraySum(nums, k) {\n  return 0;\n}"
  );
  const [draftTestCases, setDraftTestCases] = useState<DraftTestCase[]>([
    { inputData: '{"nums":[1,1,1],"k":2}', expectedOut: "2", isHidden: false },
    { inputData: '{"nums":[1,2,3],"k":3}', expectedOut: "2", isHidden: true },
  ]);

  // Room scheduler state
  const [roomTitle, setRoomTitle] = useState("Frontend & DSA Technical Round");
  const [roomProblemId, setRoomProblemId] = useState("");
  const [roomLanguage, setRoomLanguage] = useState("javascript");

  // Interactive Hiring Rubric Slider Panel
  const [rubricRoomCode, setRubricRoomCode] = useState("PEER-101");
  const [problemSolving, setProblemSolving] = useState(4);
  const [codeQuality, setCodeQuality] = useState(4);
  const [communication, setCommunication] = useState(5);
  const [complexity, setComplexity] = useState(4);
  const [recommendation, setRecommendation] = useState<
    "STRONG_HIRE" | "HIRE" | "LEAN_NO" | "NO_HIRE"
  >("HIRE");
  const [feedbackNotes, setFeedbackNotes] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [pRes, rRes, sRes, rbRes] = await Promise.all([
        apiFetch<{ problems: Problem[] }>("/api/problems"),
        apiFetch<{ rooms: Room[] }>("/api/rooms"),
        apiFetch<{ submissions: Submission[] }>("/api/submissions"),
        apiFetch<{ rubrics: Rubric[] }>("/api/rubrics"),
      ]);
      setProblems(pRes.problems);
      setRooms(rRes.rooms);
      setSubmissions(sRes.submissions);
      setRubrics(rbRes.rubrics);
      if (pRes.problems[0] && !roomProblemId) {
        setRoomProblemId(pRes.problems[0].id);
      }
      if (rRes.rooms[0]) {
        setRubricRoomCode(rRes.rooms[0].roomCode);
      }
    } catch (err) {
      toast({
        title: "Failed to load interviewer workspace",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast, roomProblemId]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "INTERVIEWER" && user.role !== "ADMIN") {
      router.replace(getDashboardPath(user.role));
      return;
    }
    void loadData();
  }, [user, authLoading, router, loadData]);

  const addTestCaseRow = () => {
    setDraftTestCases((prev) => [
      ...prev,
      { inputData: '{"nums":[]}', expectedOut: "0", isHidden: true },
    ]);
  };

  const removeTestCaseRow = (idx: number) => {
    if (draftTestCases.length <= 1) return;
    setDraftTestCases((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateTestCaseRow = (idx: number, patch: Partial<DraftTestCase>) => {
    setDraftTestCases((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const handleCreateProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const topicTags = topicsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiFetch<{ problem: Problem }>("/api/problems", {
        method: "POST",
        body: JSON.stringify({
          title,
          difficulty,
          topicTags,
          statementMd,
          starterCode: {
            javascript: starterJs,
            python: "# Write your Python solution here\ndef solve(*args):\n    pass\n",
            java: "class Solution {\n    // Write your Java solution here\n}\n",
            cpp: "// Write your C++ solution here\n",
          },
          testCases: draftTestCases,
        }),
      });
      toast({
        title: "Custom problem published",
        description: `"${res.problem.title}" added with ${draftTestCases.length} test cases.`,
        type: "success",
      });
      setTitle("");
      setDrawerOpen(false);
      void loadData();
    } catch (err) {
      toast({
        title: "Error creating problem",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
    }
  };

  const handleScheduleRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ room: Room }>("/api/rooms", {
        method: "POST",
        body: JSON.stringify({
          title: roomTitle,
          problemId: roomProblemId || problems[0]?.id,
          language: roomLanguage,
          status: "ACTIVE",
        }),
      });
      toast({
        title: `Interview room ${res.room.roomCode} ready`,
        description: "Share the room code with your candidate or launch now.",
        type: "success",
      });
      void loadData();
    } catch (err) {
      toast({
        title: "Failed to schedule room",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
    }
  };

  const handleSubmitRubric = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/rubrics", {
        method: "POST",
        body: JSON.stringify({
          roomCode: rubricRoomCode,
          problemSolving,
          codeQuality,
          communication,
          complexity,
          recommendation,
          feedbackNotes,
        }),
      });
      toast({
        title: "Hiring rubric submitted",
        description: `Evaluation saved for room ${rubricRoomCode}.`,
        type: "success",
      });
      setFeedbackNotes("");
      void loadData();
    } catch (err) {
      toast({
        title: "Failed to submit rubric",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
    }
  };

  const totalRubricPoints = problemSolving + codeQuality + communication + complexity;
  const avgRubricScore = (totalRubricPoints / 4).toFixed(1);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar subtitle="Interviewer & Mentor Hub" />

      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="emerald">Interviewer / Mentor Role</Badge>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
              Host Interviews, Author Challenges &amp; Score Rubrics
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="primary" onClick={() => setDrawerOpen(true)}>
              <PlusCircle className="h-4 w-4" /> New Problem
            </Button>
            <Button
              variant="emerald"
              onClick={() => router.push(`/room/${rooms[0]?.roomCode || "PEER-101"}`)}
            >
              <ExternalLink className="h-4 w-4" /> Join Active Room
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive Hiring Rubric Slider Panel */}
          <Card className="lg:col-span-6 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-emerald-400" /> Interactive Hiring Rubric
                </h2>
                <p className="text-xs text-slate-500">
                  Drag sliders to score candidate competencies in real time.
                </p>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold font-mono text-emerald-400">
                  {totalRubricPoints}
                  <span className="text-xs text-slate-400">/20</span>
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  Avg {avgRubricScore} / 5.0
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmitRubric} className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={rubricRoomCode}
                  onChange={(e) => setRubricRoomCode(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F19] px-2.5 text-xs font-mono"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.roomCode}>
                      {r.roomCode}
                    </option>
                  ))}
                </select>
                <select
                  value={recommendation}
                  onChange={(e) =>
                    setRecommendation(
                      e.target.value as "STRONG_HIRE" | "HIRE" | "LEAN_NO" | "NO_HIRE"
                    )
                  }
                  className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F19] px-2.5 text-xs"
                >
                  <option value="STRONG_HIRE">Strong Hire</option>
                  <option value="HIRE">Hire</option>
                  <option value="LEAN_NO">Lean No</option>
                  <option value="NO_HIRE">No Hire</option>
                </select>
              </div>

              <div className="space-y-3">
                {[
                  { label: "Problem Solving", val: problemSolving, set: setProblemSolving },
                  { label: "Code Quality", val: codeQuality, set: setCodeQuality },
                  { label: "Communication", val: communication, set: setCommunication },
                  { label: "Time Complexity", val: complexity, set: setComplexity },
                ].map((axis) => (
                  <div key={axis.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">
                        {axis.label}
                      </span>
                      <span className="font-mono font-semibold text-emerald-400">
                        {axis.val} / 5
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={axis.val}
                      onChange={(e) => axis.set(Number(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </div>
                ))}
              </div>

              <Textarea
                required
                rows={3}
                placeholder="Structured hiring notes, strengths & areas to probe..."
                value={feedbackNotes}
                onChange={(e) => setFeedbackNotes(e.target.value)}
              />
              <Button type="submit" variant="emerald" className="w-full">
                <CheckSquare className="h-4 w-4" /> Submit Hiring Rubric
              </Button>
            </form>
          </Card>

          {/* Schedule Room + Authored Problem Bank */}
          <div className="lg:col-span-6 space-y-6">
            <Card className="p-5 space-y-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarPlus className="h-4 w-4 text-indigo-400" /> Schedule Live Mock Interview
              </h2>
              <form onSubmit={handleScheduleRoom} className="space-y-3">
                <Input
                  required
                  value={roomTitle}
                  onChange={(e) => setRoomTitle(e.target.value)}
                  placeholder="Session title"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={roomProblemId}
                    onChange={(e) => setRoomProblemId(e.target.value)}
                    className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F19] px-2.5 text-xs"
                  >
                    {problems.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                  <select
                    value={roomLanguage}
                    onChange={(e) => setRoomLanguage(e.target.value)}
                    className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F19] px-2.5 text-xs"
                  >
                    <option value="javascript">JavaScript</option>
                    <option value="python">Python</option>
                    <option value="java">Java</option>
                    <option value="cpp">C++</option>
                  </select>
                </div>
                <Button type="submit" className="w-full">
                  Create &amp; Open Interview Room
                </Button>
              </form>

              <div className="pt-2 space-y-1.5">
                <div className="text-xs font-medium text-slate-500">Scheduled &amp; Active Rooms</div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {rooms.map((rm) => (
                    <div
                      key={rm.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-indigo-400 mr-2">
                          {rm.roomCode}
                        </span>
                        <span className="text-slate-700 dark:text-slate-300 truncate">
                          {rm.problem?.title || rm.title}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => router.push(`/room/${rm.roomCode}`)}
                      >
                        Enter
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* Problem Bank Quick List */}
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-indigo-400" /> Problem Bank ({problems.length})
                </h2>
                <Button size="sm" variant="outline" onClick={() => setDrawerOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add Problem
                </Button>
              </div>
              {loading ? (
                <Skeleton className="h-32" />
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {problems.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-slate-900 dark:text-white truncate">
                          {p.title}
                        </span>
                        <Badge
                          variant={
                            p.difficulty === "EASY"
                              ? "emerald"
                              : p.difficulty === "MEDIUM"
                              ? "amber"
                              : "rose"
                          }
                        >
                          {p.difficulty}
                        </Badge>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500">
                        {p.testCases.length} cases
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>

        {/* Submitted Rubrics & Candidate Submissions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-indigo-400" /> Submitted Hiring Rubrics
            </h2>
            <div className="space-y-2.5">
              {rubrics.map((rb) => (
                <div
                  key={rb.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-indigo-400">
                      Room {rb.room?.roomCode || rb.roomId.slice(0, 8)}
                    </span>
                    <Badge variant={rb.recommendation.includes("HIRE") ? "emerald" : "amber"}>
                      {rb.recommendation}
                    </Badge>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{rb.feedbackNotes}</p>
                  <div className="flex gap-3 font-mono text-[11px] text-slate-500">
                    <span>PS: {rb.problemSolving}/5</span>
                    <span>Code: {rb.codeQuality}/5</span>
                    <span>Comm: {rb.communication}/5</span>
                    <span>Big-O: {rb.complexity}/5</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-400" /> Candidate Submissions for Review
            </h2>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {submissions.slice(0, 8).map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">
                      {sub.user?.fullName || "Candidate"} — {sub.problem?.title}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {sub.language} · {sub.passedCount}/{sub.totalCount} cases
                    </div>
                  </div>
                  <Badge variant={sub.status === "ACCEPTED" ? "emerald" : "amber"}>
                    {sub.status}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </motion.main>

      {/* Interactive "New Problem" Slide-Over Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="w-full max-w-xl h-full bg-[#111827] border-l border-slate-800 flex flex-col shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                <h3 className="font-bold text-white flex items-center gap-2">
                  <PlusCircle className="h-4 w-4 text-emerald-400" /> Author New Problem
                </h3>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form
                onSubmit={handleCreateProblem}
                className="flex-1 overflow-y-auto p-5 space-y-4 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-slate-400">Title</label>
                    <Input
                      required
                      placeholder="e.g. Subarray Sum Equals K"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400">Difficulty</label>
                    <select
                      value={difficulty}
                      onChange={(e) =>
                        setDifficulty(e.target.value as "EASY" | "MEDIUM" | "HARD")
                      }
                      className="w-full h-9 rounded-lg border border-slate-700 bg-[#0B0F19] px-3 text-slate-100"
                    >
                      <option value="EASY">EASY</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HARD">HARD</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400">Topic Tags (comma-separated)</label>
                  <Input
                    value={topicsText}
                    onChange={(e) => setTopicsText(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-400">Statement (Markdown)</label>
                    <div className="flex rounded-md border border-slate-800 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setStatementMode("write")}
                        className={`px-2 py-0.5 rounded ${
                          statementMode === "write"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-400"
                        }`}
                      >
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatementMode("preview")}
                        className={`px-2 py-0.5 rounded ${
                          statementMode === "preview"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-400"
                        }`}
                      >
                        Preview
                      </button>
                    </div>
                  </div>
                  {statementMode === "write" ? (
                    <Textarea
                      rows={4}
                      value={statementMd}
                      onChange={(e) => setStatementMd(e.target.value)}
                    />
                  ) : (
                    <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-3 min-h-[100px]">
                      <MarkdownRenderer content={statementMd} />
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400">Starter Code (JavaScript)</label>
                  <Textarea
                    rows={3}
                    className="font-mono text-xs"
                    value={starterJs}
                    onChange={(e) => setStarterJs(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 font-medium">
                      Dynamic Test Cases ({draftTestCases.length})
                    </span>
                    <Button type="button" size="sm" variant="outline" onClick={addTestCaseRow}>
                      <Plus className="h-3.5 w-3.5" /> Add Case
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {draftTestCases.map((tc, idx) => (
                      <div
                        key={idx}
                        className={`rounded-lg border p-2.5 space-y-2 ${
                          tc.isHidden
                            ? "border-amber-500/30 bg-amber-500/5"
                            : "border-slate-800 bg-[#0B0F19]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() =>
                              updateTestCaseRow(idx, { isHidden: !tc.isHidden })
                            }
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                              tc.isHidden
                                ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                                : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                            }`}
                          >
                            Case #{idx + 1}: {tc.isHidden ? "Hidden" : "Visible"}
                          </button>
                          {draftTestCases.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeTestCaseRow(idx)}
                              className="text-slate-500 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            placeholder="JSON input"
                            className="font-mono text-xs"
                            value={tc.inputData}
                            onChange={(e) =>
                              updateTestCaseRow(idx, { inputData: e.target.value })
                            }
                          />
                          <Input
                            placeholder="Expected output"
                            className="font-mono text-xs"
                            value={tc.expectedOut}
                            onChange={(e) =>
                              updateTestCaseRow(idx, { expectedOut: e.target.value })
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Button type="submit" variant="emerald" className="w-full" size="lg">
                  Publish Problem &amp; Test Cases
                </Button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

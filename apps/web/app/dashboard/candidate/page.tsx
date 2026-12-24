"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Eye,
  Flame,
  Inbox,
  Play,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { Navbar } from "@/components/Navbar";
import { ScoreCard } from "@/components/ScoreCard";
import { TopicMasteryPoint, TopicRadarChart } from "@/components/TopicRadarChart";
import { Badge, Button, Card, Input, Skeleton, useToast } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { getDashboardPath, useAuth } from "@/lib/auth-context";
import { Problem, Room, Submission } from "@/lib/types";

const TOPICS = ["ALL", "Arrays", "DP", "Graphs", "Trees", "SQL", "Hash Table", "Design"];

const ACTIVITY_CELLS = [
  1, 3, 2, 0, 4, 2, 1, 2, 3, 4, 1, 0, 2, 3, 4, 3, 2, 1, 0, 2, 4, 3, 2, 4, 3, 1, 2, 4,
];

export default function CandidateDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [problems, setProblems] = useState<Problem[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  const [difficulty, setDifficulty] = useState("ALL");
  const [topic, setTopic] = useState("ALL");
  const [search, setSearch] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);

  // Create Live Room Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [modalProblemId, setModalProblemId] = useState("");
  const [modalLang, setModalLang] = useState("javascript");
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [createdRoom, setCreatedRoom] = useState<Room | null>(null);

  // Quick-Inspect Problem Modal
  const [previewProblem, setPreviewProblem] = useState<Problem | null>(null);
  const [previewLang, setPreviewLang] = useState<string>("javascript");

  const loadData = useCallback(async () => {
    try {
      const [probRes, subRes, roomRes] = await Promise.all([
        apiFetch<{ problems: Problem[] }>("/api/problems"),
        apiFetch<{ submissions: Submission[] }>("/api/submissions"),
        apiFetch<{ rooms: Room[] }>("/api/rooms"),
      ]);
      setProblems(probRes.problems);
      setSubmissions(subRes.submissions);
      setRooms(roomRes.rooms);
      if (probRes.problems[0] && !modalProblemId) {
        setModalProblemId(probRes.problems[0].id);
      }
    } catch (err) {
      toast({
        title: "Failed to load dashboard",
        description: err instanceof Error ? err.message : "Error fetching data",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast, modalProblemId]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "CANDIDATE" && user.role !== "ADMIN") {
      router.replace(getDashboardPath(user.role));
      return;
    }
    void loadData();
  }, [user, authLoading, router, loadData]);

  const solvedProblemIds = useMemo(
    () => new Set(submissions.filter((s) => s.status === "ACCEPTED").map((s) => s.problemId)),
    [submissions]
  );

  const filteredProblems = useMemo(() => {
    return problems.filter((p) => {
      if (difficulty !== "ALL" && p.difficulty !== difficulty) return false;
      if (
        topic !== "ALL" &&
        !p.topicTags.some((t) => t.toLowerCase() === topic.toLowerCase())
      ) {
        return false;
      }
      if (
        search &&
        !p.title.toLowerCase().includes(search.toLowerCase()) &&
        !p.topicTags.some((t) => t.toLowerCase().includes(search.toLowerCase()))
      ) {
        return false;
      }
      return true;
    });
  }, [problems, difficulty, topic, search]);

  const radarData: TopicMasteryPoint[] = useMemo(() => {
    const coreTopics = ["Arrays", "DP", "Graphs", "Trees", "SQL"];
    return coreTopics.map((t) => {
      const matchingSubs = submissions.filter((s) =>
        s.problem?.topicTags?.some((tag) => tag.toLowerCase().includes(t.toLowerCase()))
      );
      if (matchingSubs.length === 0) return { topic: t, mastery: 44, fullMark: 100 };
      const accepted = matchingSubs.filter((s) => s.status === "ACCEPTED").length;
      const avgScore = Math.min(100, Math.round(52 + (accepted / matchingSubs.length) * 45));
      return { topic: t, mastery: avgScore, fullMark: 100 };
    });
  }, [submissions]);

  const handleCreateRoomDirect = async (problemId: string, lang: string) => {
    setCreatingRoom(true);
    try {
      const prob = problems.find((p) => p.id === problemId);
      const res = await apiFetch<{ room: Room }>("/api/rooms", {
        method: "POST",
        body: JSON.stringify({
          title: `Live Session: ${prob?.title || "Coding Challenge"}`,
          problemId,
          language: lang,
          status: "ACTIVE",
        }),
      });
      setCreatedRoom(res.room);
      setRooms((prev) => [res.room, ...prev]);
      toast({
        title: `Room ${res.room.roomCode} created`,
        description: "Share the invite link or enter the room now.",
        type: "success",
      });
      return res.room;
    } catch (err) {
      toast({
        title: "Could not create room",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
      return null;
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/room/${cleaned}`);
  };

  const copyShareLink = (roomCode: string) => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/room/${roomCode}`
        : `/room/${roomCode}`;
    navigator.clipboard.writeText(url);
    toast({
      title: "Room invite link copied",
      description: url,
      type: "info",
    });
  };

  const acceptedCount = submissions.filter((s) => s.status === "ACCEPTED").length;
  const readinessPct =
    problems.length > 0 ? Math.round((solvedProblemIds.size / problems.length) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar subtitle="Candidate Workspace" />

      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 space-y-6"
      >
        {/* Hero + Streak Heatmap + Radar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 p-5 flex flex-col justify-between space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="indigo">Candidate Dashboard</Badge>
                  <Badge variant="emerald">
                    <Flame className="h-3 w-3" /> 6-Day Streak
                  </Badge>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-2">
                  Welcome back, {user?.fullName || "Candidate"}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Practice algorithms, track topic mastery, and collaborate in real-time rooms.
                </p>
              </div>
              <div className="flex gap-2.5">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F19] px-3.5 py-2 text-center">
                  <div className="text-lg font-bold font-mono text-emerald-400">
                    {acceptedCount}
                  </div>
                  <div className="text-[11px] text-slate-500">Accepted</div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F19] px-3.5 py-2 text-center">
                  <div className="text-lg font-bold font-mono text-indigo-400">
                    {readinessPct}%
                  </div>
                  <div className="text-[11px] text-slate-500">Solved</div>
                </div>
              </div>
            </div>

            {/* 28-Day Coding Activity Heatmap */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F19] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-emerald-400" /> 4-Week Coding Activity
                </span>
                <span className="font-mono text-slate-400">
                  {solvedProblemIds.size}/{problems.length} challenges completed
                </span>
              </div>
              <div className="grid grid-cols-14 sm:grid-cols-28 gap-1">
                {ACTIVITY_CELLS.map((level, idx) => (
                  <div
                    key={idx}
                    title={`Day ${idx + 1}: ${level} submissions`}
                    className={`h-3.5 rounded-sm transition-transform hover:scale-125 ${
                      level === 0
                        ? "bg-slate-200 dark:bg-slate-800"
                        : level === 1
                        ? "bg-emerald-900/70"
                        : level === 2
                        ? "bg-emerald-700/80"
                        : level === 3
                        ? "bg-emerald-500"
                        : "bg-emerald-400"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Create Live Room Modal Trigger + Join Room by Code */}
            <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <form onSubmit={handleJoinRoom} className="flex flex-1 gap-2">
                <Input
                  placeholder="Join room by code (e.g. PEER-101)"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  className="font-mono uppercase"
                />
                <Button type="submit" variant="primary" className="shrink-0">
                  <Users className="h-4 w-4" /> Join
                </Button>
              </form>
              <Button
                variant="emerald"
                onClick={() => {
                  setCreatedRoom(null);
                  setCreateModalOpen(true);
                }}
                disabled={problems.length === 0}
                className="shrink-0"
              >
                <Plus className="h-4 w-4" /> Create Live Room
              </Button>
            </div>

            {/* Active / Scheduled Rooms quick list */}
            <div className="flex flex-wrap gap-2">
              {rooms.slice(0, 4).map((rm) => (
                <button
                  key={rm.id}
                  onClick={() => router.push(`/room/${rm.roomCode}`)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F19] px-3 py-1.5 text-xs hover:border-indigo-500/60 hover:-translate-y-0.5 transition-all"
                >
                  <span className="font-mono font-semibold text-indigo-400">
                    {rm.roomCode}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300 truncate max-w-[150px]">
                    {rm.problem?.title || rm.title}
                  </span>
                  <Badge variant={rm.status === "ACTIVE" ? "emerald" : "slate"}>
                    {rm.status}
                  </Badge>
                </button>
              ))}
            </div>
          </Card>

          {/* Recharts Topic Mastery Radar */}
          <Card className="lg:col-span-5 p-5">
            <div className="mb-1">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="h-4 w-4 text-indigo-400" /> Topic Mastery Radar
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hover vertices for mastery % across Arrays, DP, Graphs, Trees &amp; SQL
              </p>
            </div>
            {loading ? <Skeleton className="h-64 w-full" /> : <TopicRadarChart data={radarData} />}
          </Card>
        </div>

        {/* Problem Library with Animated Filter Grid */}
        <Card className="p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Code2 className="h-4 w-4 text-indigo-400" /> Coding Challenges ({filteredProblems.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Filter instantly by difficulty or topic, preview specs, or solve in a live room.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-56">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
                <Input
                  placeholder="Search problems or tags..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 h-8 text-xs"
                />
              </div>

              <div className="flex rounded-lg border border-slate-200 dark:border-slate-800 p-0.5 text-[11px]">
                {["ALL", "EASY", "MEDIUM", "HARD"].map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      difficulty === d
                        ? "bg-indigo-600 text-white"
                        : "text-slate-500 hover:text-slate-200"
                    }`}
                  >
                    {d === "ALL" ? "All" : d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Clickable Topic Filter Chips */}
          <div className="flex flex-wrap gap-1.5">
            {TOPICS.map((t) => (
              <button
                key={t}
                onClick={() => setTopic(t)}
                className={`rounded-full px-3 py-1 text-xs font-medium border transition-all ${
                  topic === t
                    ? "border-indigo-500 bg-indigo-500/20 text-indigo-300"
                    : "border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-200"
                }`}
              >
                {t === "ALL" ? "All Topics" : t}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          ) : filteredProblems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-10 text-center space-y-2">
              <Inbox className="h-8 w-8 text-slate-500 mx-auto" />
              <p className="text-sm font-medium text-slate-300">No matching challenges</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setDifficulty("ALL");
                  setTopic("ALL");
                  setSearch("");
                }}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <AnimatePresence>
                {filteredProblems.map((prob) => {
                  const isSolved = solvedProblemIds.has(prob.id);
                  const diffVariant =
                    prob.difficulty === "EASY"
                      ? "emerald"
                      : prob.difficulty === "MEDIUM"
                      ? "amber"
                      : "rose";
                  return (
                    <motion.div
                      layout
                      key={prob.id}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      whileHover={{ y: -2 }}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F19] p-4 flex items-center justify-between gap-3 hover:border-indigo-500/50 transition-colors"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2">
                          {isSolved && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                          )}
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {prob.title}
                          </h3>
                          <Badge variant={diffVariant}>{prob.difficulty}</Badge>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {prob.topicTags.map((tag) => (
                            <span
                              key={tag}
                              className="text-[11px] rounded bg-slate-200/70 dark:bg-slate-800 px-2 py-0.5 text-slate-600 dark:text-slate-300"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setPreviewProblem(prob);
                            setPreviewLang("javascript");
                          }}
                          title="Preview problem & test cases"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          onClick={async () => {
                            const created = await handleCreateRoomDirect(prob.id, "javascript");
                            if (created) router.push(`/room/${created.roomCode}`);
                          }}
                          disabled={creatingRoom}
                        >
                          <Play className="h-3.5 w-3.5" /> Solve
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </Card>

        {/* Interactive Submission History Cards */}
        <Card className="p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="h-4 w-4 text-emerald-400" /> Recent Submissions &amp; AI Evaluations
          </h2>

          {submissions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
              No submissions yet. Solve a challenge above to see verdicts and AI scorecards!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F19] p-4 flex items-center justify-between gap-3 hover:border-indigo-500/40 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {sub.problem?.title || sub.problemId}
                      </span>
                      <Badge
                        variant={
                          sub.status === "ACCEPTED"
                            ? "emerald"
                            : sub.status === "TLE" || sub.status === "WRONG_ANSWER"
                            ? "amber"
                            : sub.status === "ERROR"
                            ? "rose"
                            : "indigo"
                        }
                      >
                        {sub.status}
                      </Badge>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 flex flex-wrap gap-2">
                      <span>{sub.language}</span>
                      <span>· {sub.passedCount}/{sub.totalCount} cases</span>
                      {sub.runtimeMs && <span>· {sub.runtimeMs} ms</span>}
                      {sub.aiScorecard && (
                        <span className="text-indigo-400 font-semibold">
                          · AI {sub.aiScorecard.overallScore}/100
                        </span>
                      )}
                    </div>
                  </div>

                  {sub.aiScorecard ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedSubmission(sub)}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-indigo-400" /> Scorecard
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => router.push(`/room/${rooms[0]?.roomCode || "PEER-101"}`)}
                    >
                      Room <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}

          {selectedSubmission?.aiScorecard && (
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">
                  AI Scorecard — {selectedSubmission.problem?.title}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedSubmission(null)}
                >
                  Close
                </Button>
              </div>
              <ScoreCard scorecard={selectedSubmission.aiScorecard} />
            </div>
          )}
        </Card>
      </motion.main>

      {/* Create Live Room Modal */}
      <AnimatePresence>
        {createModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
            onClick={() => setCreateModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#111827] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-400" /> Create Live Collaborative Room
                </h3>
                <button
                  onClick={() => setCreateModalOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="text-slate-400 font-medium">Select Problem</label>
                  <select
                    value={modalProblemId}
                    onChange={(e) => setModalProblemId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-700 bg-[#0B0F19] px-3 text-slate-100"
                  >
                    {problems.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.difficulty})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-400 font-medium">Starter Language</label>
                  <select
                    value={modalLang}
                    onChange={(e) => setModalLang(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-700 bg-[#0B0F19] px-3 text-slate-100 font-mono"
                  >
                    <option value="javascript">JavaScript (Node VM)</option>
                    <option value="python">Python 3</option>
                    <option value="java">Java 17</option>
                    <option value="cpp">C++ 17</option>
                    <option value="sql">SQL</option>
                  </select>
                </div>

                {createdRoom ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-emerald-300 text-sm">
                        {createdRoom.roomCode}
                      </span>
                      <Badge variant="emerald">ACTIVE</Badge>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => copyShareLink(createdRoom.roomCode)}
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Invite Link
                      </Button>
                      <Button
                        size="sm"
                        variant="emerald"
                        className="flex-1"
                        onClick={() => router.push(`/room/${createdRoom.roomCode}`)}
                      >
                        Enter Room →
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    variant="emerald"
                    className="w-full"
                    disabled={creatingRoom}
                    onClick={() => handleCreateRoomDirect(modalProblemId, modalLang)}
                  >
                    {creatingRoom ? "Creating..." : "Generate Shareable Room"}
                  </Button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Problem Quick-Inspect Modal */}
      <AnimatePresence>
        {previewProblem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
            onClick={() => setPreviewProblem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-slate-700 bg-[#111827] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <h3 className="font-bold text-white">{previewProblem.title}</h3>
                  <Badge
                    variant={
                      previewProblem.difficulty === "EASY"
                        ? "emerald"
                        : previewProblem.difficulty === "MEDIUM"
                        ? "amber"
                        : "rose"
                    }
                  >
                    {previewProblem.difficulty}
                  </Badge>
                </div>
                <button
                  onClick={() => setPreviewProblem(null)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <MarkdownRenderer content={previewProblem.statementMd} />
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Starter Template
                    </span>
                    <div className="flex gap-1">
                      {Object.keys(previewProblem.starterCode).map((lang) => (
                        <button
                          key={lang}
                          onClick={() => setPreviewLang(lang)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                            previewLang === lang
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-800 text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>
                  </div>
                  <pre className="rounded-lg border border-slate-800 bg-[#0B0F19] p-3 text-xs font-mono text-slate-200 overflow-x-auto max-h-48">
                    <code>{previewProblem.starterCode[previewLang] || ""}</code>
                  </pre>
                </div>
              </div>

              <div className="border-t border-slate-800 px-5 py-3 flex items-center justify-between bg-[#0D1322]">
                <span className="text-xs text-slate-500">
                  {previewProblem.testCases.filter((t) => !t.isHidden).length} visible ·{" "}
                  {previewProblem.testCases.filter((t) => t.isHidden).length} hidden test cases
                </span>
                <Button
                  onClick={async () => {
                    const target = previewProblem;
                    setPreviewProblem(null);
                    const created = await handleCreateRoomDirect(target.id, previewLang);
                    if (created) router.push(`/room/${created.roomCode}`);
                  }}
                >
                  <Play className="h-4 w-4" /> Launch in Live Room
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

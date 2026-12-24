"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Database,
  Eye,
  Inbox,
  Play,
  RefreshCw,
  Server,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { LatencyPoint, QueueLatencyChart } from "@/components/QueueLatencyChart";
import { ScoreCard } from "@/components/ScoreCard";
import { Badge, Button, Card, Skeleton, useToast } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { getDashboardPath, useAuth } from "@/lib/auth-context";
import { getSocket } from "@/lib/socket";
import { AIScorecard, Problem, Submission } from "@/lib/types";

interface AdminMetricsResponse {
  metrics: {
    totalUsers: number;
    totalProblems: number;
    activeRooms: number;
    totalRooms: number;
    totalSubmissions: number;
    acceptedRate: number;
    avgQueueLatencyMs: number;
    flaggedCount: number;
    dbMode: string;
    queue: {
      mode: string;
      waiting: number;
      active: number;
      completed: number;
      workerStatus: string;
    };
    sockets: {
      activeSocketRooms: number;
      connectedUsers: number;
    };
  };
  latencySeries: LatencyPoint[];
  flaggedSubmissions: Submission[];
  recentSubmissions: Submission[];
}

export default function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [data, setData] = useState<AdminMetricsResponse | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [inspectedSub, setInspectedSub] = useState<Submission | null>(null);
  const [dispatchingTest, setDispatchingTest] = useState(false);
  const [runningAiForSub, setRunningAiForSub] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [metricsRes, probRes] = await Promise.all([
        apiFetch<AdminMetricsResponse>("/api/admin/metrics"),
        apiFetch<{ problems: Problem[] }>("/api/problems"),
      ]);
      setData(metricsRes);
      setProblems(probRes.problems);
    } catch (err) {
      toast({
        title: "Failed to load admin metrics",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "ADMIN") {
      router.replace(getDashboardPath(user.role));
      return;
    }
    void loadData();

    const socket = getSocket();
    const onGlobalSubmission = () => {
      void loadData();
    };
    socket.on("global_submission_status", onGlobalSubmission);
    return () => {
      socket.off("global_submission_status", onGlobalSubmission);
    };
  }, [user, authLoading, router, loadData]);

  const filteredSubmissions = useMemo(() => {
    if (!data) return [];
    return data.recentSubmissions.filter((s) => {
      if (statusFilter === "ALL") return true;
      if (statusFilter === "FLAGGED") return Boolean(s.flaggedReason);
      return s.status === statusFilter;
    });
  }, [data, statusFilter]);

  const handleDispatchBenchmark = async () => {
    if (!problems[0]) return;
    setDispatchingTest(true);
    try {
      await apiFetch("/api/submissions", {
        method: "POST",
        body: JSON.stringify({
          problemId: problems[0].id,
          language: "javascript",
          sourceCode: problems[0].starterCode.javascript || "function twoSum(){ return []; }",
          explanation: "Admin health benchmark probe",
          mode: "submit",
        }),
      });
      toast({
        title: "Benchmark job dispatched",
        description: "Watch the queue monitor & latency chart update live.",
        type: "success",
      });
    } catch (err) {
      toast({
        title: "Benchmark failed",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
    } finally {
      setDispatchingTest(false);
    }
  };

  const handleGenerateScorecardForSub = async (sub: Submission) => {
    setRunningAiForSub(true);
    try {
      const res = await apiFetch<{ scorecard: AIScorecard }>("/api/ai/evaluate", {
        method: "POST",
        body: JSON.stringify({
          problemId: sub.problemId,
          submissionId: sub.id,
          language: sub.language,
          sourceCode: sub.sourceCode,
          explanation: sub.explanation,
          status: sub.status,
        }),
      });
      setInspectedSub({ ...sub, aiScorecard: res.scorecard });
      void loadData();
      toast({
        title: "AI Scorecard generated",
        description: `Score: ${res.scorecard.overallScore}/100`,
        type: "success",
      });
    } catch (err) {
      toast({
        title: "Evaluation failed",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
    } finally {
      setRunningAiForSub(false);
    }
  };

  const handleDeleteProblem = async (id: string, title: string) => {
    try {
      await apiFetch(`/api/problems/${id}`, { method: "DELETE" });
      toast({
        title: "Problem removed",
        description: `"${title}" deleted from global problem bank.`,
        type: "info",
      });
      void loadData();
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar subtitle="Admin Governance & Telemetry" />

      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="amber">Admin Governance Console</Badge>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
              Queue Health, Similarity Alerts &amp; Problem Bank CRUD
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="emerald"
              size="sm"
              onClick={handleDispatchBenchmark}
              disabled={dispatchingTest || problems.length === 0}
            >
              <Play className="h-3.5 w-3.5" />
              {dispatchingTest ? "Dispatching..." : "Dispatch Queue Probe"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => loadData()}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          </div>
        </div>

        {/* KPI Grid */}
        {loading || !data ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4 space-y-1">
              <div className="text-xs text-slate-500 flex items-center justify-between">
                <span>Active / Total Rooms</span>
                <Activity className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {data.metrics.activeRooms}{" "}
                <span className="text-xs text-slate-400">/ {data.metrics.totalRooms}</span>
              </div>
              <div className="text-[11px] text-slate-500">
                {data.metrics.sockets.connectedUsers} live socket users
              </div>
            </Card>

            <Card className="p-4 space-y-1">
              <div className="text-xs text-slate-500 flex items-center justify-between">
                <span>Queue Avg Latency</span>
                <Server className="h-4 w-4 text-indigo-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-indigo-400">
                {data.metrics.avgQueueLatencyMs} ms
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                Mode: {data.metrics.queue.mode}
              </div>
            </Card>

            <Card className="p-4 space-y-1">
              <div className="text-xs text-slate-500 flex items-center justify-between">
                <span>Worker Health</span>
                <Database className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <Badge variant="emerald">{data.metrics.queue.workerStatus}</Badge>
                <span className="text-xs font-mono text-slate-400">
                  {data.metrics.totalSubmissions} jobs
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                DB: {data.metrics.dbMode}
              </div>
            </Card>

            <Card className="p-4 space-y-1">
              <div className="text-xs text-slate-500 flex items-center justify-between">
                <span>Similarity Flags</span>
                <ShieldAlert className="h-4 w-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-amber-400">
                {data.metrics.flaggedCount}
              </div>
              <div className="text-[11px] text-slate-500">
                {data.metrics.acceptedRate}% global acceptance rate
              </div>
            </Card>
          </div>
        )}

        {/* Charts + Flagged Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Async Queue Latency &amp; Sandbox Runtime
                </h2>
                <p className="text-xs text-slate-500">
                  Real-time BullMQ / worker dispatch latency across recent submissions
                </p>
              </div>
              <Badge variant="indigo">Live Telemetry</Badge>
            </div>
            {data ? <QueueLatencyChart data={data.latencySeries} /> : <Skeleton className="h-64" />}
          </Card>

          <Card className="lg:col-span-5 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" /> Flagged Submissions &amp; Similarity Alerts
            </h2>
            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {data?.flaggedSubmissions.length ? (
                data.flaggedSubmissions.map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => setInspectedSub(sub)}
                    className="w-full text-left rounded-lg border border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 p-3 text-xs space-y-1 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {sub.user?.fullName || sub.userId} — {sub.problem?.title}
                      </span>
                      <Badge variant="amber">{sub.status}</Badge>
                    </div>
                    <p className="text-amber-300/90 font-mono text-[11px]">
                      {sub.flaggedReason}
                    </p>
                  </button>
                ))
              ) : (
                <p className="text-xs text-slate-500">No similarity alerts detected.</p>
              )}
            </div>
          </Card>
        </div>

        {/* Interactive Queue Monitor Card List */}
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Live Submission &amp; Execution Queue Monitor
            </h2>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {["ALL", "QUEUED", "RUNNING", "ACCEPTED", "WRONG_ANSWER", "TLE", "ERROR", "FLAGGED"].map(
                (f) => (
                  <button
                    key={f}
                    onClick={() => setStatusFilter(f)}
                    className={`rounded-full px-2.5 py-1 border font-medium transition-colors ${
                      statusFilter === f
                        ? "border-indigo-500 bg-indigo-500/20 text-indigo-300"
                        : "border-slate-700 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {f}
                  </button>
                )
              )}
            </div>
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center space-y-1.5">
              <Inbox className="h-7 w-7 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-400">
                No submissions match filter <strong>{statusFilter}</strong>.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredSubmissions.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setInspectedSub(sub)}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F19] p-3.5 flex items-center justify-between gap-3 hover:border-indigo-500/50 transition-all"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-indigo-400">
                        #{sub.id.slice(0, 8)}
                      </span>
                      <span className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                        {sub.problem?.title || sub.problemId}
                      </span>
                      <Badge
                        variant={
                          sub.status === "ACCEPTED"
                            ? "emerald"
                            : sub.status === "QUEUED" || sub.status === "RUNNING"
                            ? "indigo"
                            : sub.status === "ERROR"
                            ? "rose"
                            : "amber"
                        }
                      >
                        {sub.status}
                      </Badge>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 flex flex-wrap gap-2">
                      <span>{sub.user?.fullName || sub.userId.slice(0, 8)}</span>
                      <span>· {sub.language}</span>
                      <span>· queue {sub.queueLatencyMs ?? "—"}ms</span>
                      <span>· run {sub.runtimeMs ?? "—"}ms</span>
                    </div>
                  </div>
                  <Eye className="h-4 w-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Global Problem Bank CRUD */}
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Global Problem Bank ({problems.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {problems.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 dark:text-white truncate">
                    {p.title}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {p.difficulty} · {p.testCases.length} test cases
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDeleteProblem(p.id, p.title)}
                  title="Delete problem"
                >
                  <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </motion.main>

      {/* Submission Code + AI Scorecard Inspector Modal */}
      <AnimatePresence>
        {inspectedSub && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
            onClick={() => setInspectedSub(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-700 bg-[#111827] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-indigo-400">
                    {inspectedSub.id.slice(0, 8)}
                  </span>
                  <h3 className="font-semibold text-sm text-white">
                    {inspectedSub.problem?.title} ({inspectedSub.language})
                  </h3>
                  <Badge variant={inspectedSub.status === "ACCEPTED" ? "emerald" : "amber"}>
                    {inspectedSub.status}
                  </Badge>
                </div>
                <button
                  onClick={() => setInspectedSub(null)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4">
                {inspectedSub.flaggedReason && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300 font-mono">
                    Alert: {inspectedSub.flaggedReason}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-400 uppercase">
                    Submitted Source Code
                  </div>
                  <pre className="rounded-lg border border-slate-800 bg-[#0B0F19] p-3.5 text-xs font-mono text-slate-200 overflow-x-auto">
                    <code>{inspectedSub.sourceCode}</code>
                  </pre>
                </div>

                {inspectedSub.aiScorecard ? (
                  <ScoreCard scorecard={inspectedSub.aiScorecard} />
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-700 p-4 flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      No AI scorecard attached to this submission yet.
                    </span>
                    <Button
                      size="sm"
                      disabled={runningAiForSub}
                      onClick={() => handleGenerateScorecardForSub(inspectedSub)}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {runningAiForSub ? "Evaluating..." : "Run AI Scorecard"}
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

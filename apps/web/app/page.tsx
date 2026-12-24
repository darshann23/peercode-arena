"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Cpu,
  Layers,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Badge, Button, Card, useToast } from "@/components/ui/primitives";
import { getDashboardPath, useAuth } from "@/lib/auth-context";
import { Role } from "@/lib/types";

type PreviewTab = "collab" | "queue" | "ai";

export default function HomePage() {
  const { user, demoLogin } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<PreviewTab>("collab");
  const [simLang, setSimLang] = useState<"javascript" | "python">("javascript");
  const [peerNoteVisible, setPeerNoteVisible] = useState(true);

  // Interactive async pipeline simulator
  const [simStep, setSimStep] = useState<number>(4);
  const [simRunning, setSimRunning] = useState(false);

  // Interactive AI follow-up drawer
  const [selectedFollowUp, setSelectedFollowUp] = useState<number>(0);

  const handleQuickDemo = async (role: Role) => {
    try {
      const loggedIn = await demoLogin(role);
      toast({
        title: `Signed in as ${loggedIn.fullName}`,
        description: `Redirecting to ${role} dashboard...`,
        type: "success",
      });
      router.push(getDashboardPath(loggedIn.role));
    } catch (err) {
      toast({
        title: "Demo login failed",
        description: err instanceof Error ? err.message : "Could not reach API",
        type: "error",
      });
    }
  };

  const runPipelineSimulation = () => {
    if (simRunning) return;
    setSimRunning(true);
    setSimStep(1);
    setTimeout(() => setSimStep(2), 450);
    setTimeout(() => setSimStep(3), 950);
    setTimeout(() => {
      setSimStep(4);
      setSimRunning(false);
    }, 1500);
  };

  const pipelineSteps = [
    { label: "POST /api/submissions", detail: "JWT + Zod validated" },
    { label: "QUEUED (BullMQ)", detail: "Dispatched in 14ms" },
    { label: "RUNNING (Sandbox VM)", detail: "4 test cases executing" },
    { label: "ACCEPTED (4/4 Passed)", detail: "37ms · 18.0 MB" },
  ];

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden">
      {/* Ambient Background Glow */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[760px] rounded-full bg-indigo-600/15 blur-[120px]" />
        <div className="absolute top-1/3 right-0 h-[300px] w-[400px] rounded-full bg-emerald-500/10 blur-[120px]" />
      </div>

      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-10 sm:py-14 space-y-14">
        {/* Hero Split Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
              Real-Time Yjs CRDT · Async BullMQ · Gemini JSON Evaluator
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
              PeerCode Arena &amp;{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 bg-clip-text text-transparent">
                AI Mock Interview Hub
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              Pair-program in conflict-free Monaco rooms with live cursor presence, execute untrusted code asynchronously in isolated workers, and receive structured Big-O &amp; edge-case AI scorecards.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {user ? (
                <Link href={getDashboardPath(user.role)}>
                  <Button size="lg">
                    Open {user.role} Dashboard <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <Link href="/login">
                  <Button size="lg">
                    Launch Demo Portal <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              )}
              <Button variant="outline" size="lg" onClick={() => handleQuickDemo("CANDIDATE")}>
                <Terminal className="h-4 w-4 text-indigo-400" /> Candidate
              </Button>
              <Button variant="outline" size="lg" onClick={() => handleQuickDemo("INTERVIEWER")}>
                <Users className="h-4 w-4 text-emerald-400" /> Interviewer
              </Button>
              <Button variant="outline" size="lg" onClick={() => handleQuickDemo("ADMIN")}>
                <ShieldCheck className="h-4 w-4 text-amber-400" /> Admin
              </Button>
            </div>
          </div>

          {/* Interactive Live Sandbox Preview Widget */}
          <div className="lg:col-span-6">
            <Card className="overflow-hidden border-slate-700/70 bg-[#0D1322] shadow-2xl shadow-indigo-500/10">
              {/* Simulated IDE Window Chrome */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#111827] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  <span className="ml-2 text-xs font-mono text-slate-400">
                    PEER-101 · Interactive Preview
                  </span>
                </div>

                <div className="flex rounded-lg border border-slate-800 bg-[#0B0F19] p-0.5 text-[11px]">
                  <button
                    onClick={() => setActiveTab("collab")}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      activeTab === "collab"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    CRDT Room
                  </button>
                  <button
                    onClick={() => setActiveTab("queue")}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      activeTab === "queue"
                        ? "bg-emerald-600 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Async Queue
                  </button>
                  <button
                    onClick={() => setActiveTab("ai")}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      activeTab === "ai"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    AI Scorecard
                  </button>
                </div>
              </div>

              {/* Tab 1: Collaborative Room Preview */}
              {activeTab === "collab" && (
                <div className="p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] text-indigo-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
                        Aarav (L4:C22)
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Elena (L6:C15)
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setSimLang("javascript")}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                          simLang === "javascript"
                            ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        JS
                      </button>
                      <button
                        onClick={() => setSimLang("python")}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                          simLang === "python"
                            ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        Python
                      </button>
                      <button
                        onClick={() => setPeerNoteVisible((v) => !v)}
                        className="px-2 py-0.5 rounded text-[11px] border border-slate-700 text-emerald-300 hover:bg-slate-800"
                      >
                        {peerNoteVisible ? "Hide Note" : "Show Note"}
                      </button>
                    </div>
                  </div>

                  <pre className="rounded-lg border border-slate-800 bg-[#0B0F19] p-3.5 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
                    {simLang === "javascript" ? (
                      <code>{`function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const comp = target - nums[i]; // Aarav editing...
    if (seen.has(comp)) return [seen.get(comp), i];
    seen.set(nums[i], i);          // Elena pinned L6
  }
  return [];
}`}</code>
                    ) : (
                      <code>{`def twoSum(nums: list[int], target: int) -> list[int]:
    seen = {}
    for i, num in enumerate(nums):
        comp = target - num  # Aarav editing...
        if comp in seen:
            return [seen[comp], i]
        seen[num] = i        # Elena pinned L7
    return []`}</code>
                    )}
                  </pre>

                  {peerNoteVisible && (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 flex items-center justify-between gap-2">
                      <span>
                        <strong className="font-mono text-emerald-400">Elena (Line 6):</strong>{" "}
                        Clean single-pass Map! Walk me through space complexity for duplicate inputs.
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Interactive Async Queue Simulator */}
              {activeTab === "queue" && (
                <div className="p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-slate-300">
                      Click <strong>Simulate Run</strong> to watch live BullMQ worker transitions:
                    </div>
                    <Button
                      size="sm"
                      variant="emerald"
                      onClick={runPipelineSimulation}
                      disabled={simRunning}
                    >
                      {simRunning ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      {simRunning ? "Running..." : "Simulate Run"}
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {pipelineSteps.map((step, idx) => {
                      const stepNum = idx + 1;
                      const done = simStep >= stepNum;
                      const current = simRunning && simStep === stepNum;
                      return (
                        <div
                          key={step.label}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs transition-all ${
                            done
                              ? "border-emerald-500/40 bg-emerald-500/10 text-slate-100"
                              : "border-slate-800 bg-[#0B0F19] text-slate-500"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 font-mono">
                            {current ? (
                              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                            ) : done ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              <span className="h-4 w-4 rounded-full border border-slate-700 inline-block" />
                            )}
                            <span>{step.label}</span>
                          </div>
                          <span className="font-mono text-[11px] text-slate-400">
                            {done ? step.detail : "Waiting..."}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tab 3: Interactive AI Scorecard Preview */}
              {activeTab === "ai" && (
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-indigo-400" /> Gemini Structured Scorecard
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Two Sum · JavaScript · Single-Pass Hash Map
                      </div>
                    </div>
                    <div className="text-xl font-bold font-mono text-emerald-400">
                      94<span className="text-xs text-slate-400">/100</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Badge variant="indigo">Time: O(n)</Badge>
                    <Badge variant="emerald">Space: O(n)</Badge>
                    <Badge variant="slate">Readability: 9/10</Badge>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase">
                      Interactive Follow-up Questions
                    </div>
                    {[
                      "How would your approach change if the array is sorted and you must use O(1) extra space?",
                      "How would you generalize this to Three Sum while avoiding duplicate triplets?",
                    ].map((q, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedFollowUp(idx)}
                        className={`w-full text-left rounded-lg border p-2.5 text-xs transition-colors ${
                          selectedFollowUp === idx
                            ? "border-indigo-500/50 bg-indigo-500/10 text-slate-100"
                            : "border-slate-800 bg-[#0B0F19] text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <span className="font-mono text-indigo-400 mr-1.5">Q{idx + 1}.</span>
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>
        </section>

        {/* Architecture Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: Users,
              color: "bg-indigo-500/15 text-indigo-400",
              title: "Stateful Yjs + Socket.io",
              desc: "Conflict-free CRDT code sync with live participant presence, active cursor coordinates, and room chat.",
            },
            {
              icon: Cpu,
              color: "bg-emerald-500/15 text-emerald-400",
              title: "Async Execution Queue",
              desc: "Decoupled BullMQ worker queue with sandboxed VM/Judge0 execution and live verdict streaming.",
            },
            {
              icon: Zap,
              color: "bg-indigo-500/15 text-indigo-400",
              title: "Structured AI Evaluator",
              desc: "Strict JSON Gemini scorecards covering Big-O complexity, missed edge cases, and 2 follow-up questions.",
            },
            {
              icon: Layers,
              color: "bg-amber-500/15 text-amber-400",
              title: "Strict RBAC & RLS",
              desc: "Dedicated workspaces for Candidates, Interviewers, and Admins enforced by JWT middleware and RLS.",
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card
                key={pillar.title}
                className="p-5 space-y-2.5 border-slate-200 dark:border-slate-800/80 hover:border-indigo-500/40 transition-all hover:-translate-y-0.5"
              >
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${pillar.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                  {pillar.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {pillar.desc}
                </p>
              </Card>
            );
          })}
        </section>

        {/* Interactive Role Launch Cards */}
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Explore All 3 Role-Based Dashboards in One Click
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Or press <kbd className="rounded border border-slate-700 px-1.5 py-0.5 font-mono text-[10px]">Ctrl+K</kbd> anytime to switch personas or jump into a room.
              </p>
            </div>
            <Badge variant="indigo">JWT + RBAC Protected</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <button
              onClick={() => handleQuickDemo("CANDIDATE")}
              className="text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500/60 bg-slate-50/50 dark:bg-[#0B0F19] p-4 space-y-2 transition-all group"
            >
              <div className="flex items-center justify-between">
                <Badge variant="indigo">CANDIDATE</Badge>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="font-semibold text-sm text-slate-900 dark:text-white pt-1">
                Practice, Collaborate &amp; Master Topics
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Topic filters, Recharts radar mastery, live 1v1 rooms, and AI mock scorecards.
              </p>
            </button>

            <button
              onClick={() => handleQuickDemo("INTERVIEWER")}
              className="text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 bg-slate-50/50 dark:bg-[#0B0F19] p-4 space-y-2 transition-all group"
            >
              <div className="flex items-center justify-between">
                <Badge variant="emerald">INTERVIEWER</Badge>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="font-semibold text-sm text-slate-900 dark:text-white pt-1">
                Author Challenges &amp; Score Rubrics
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Create problems with hidden test cases, schedule rooms, and submit hiring rubrics.
              </p>
            </button>

            <button
              onClick={() => handleQuickDemo("ADMIN")}
              className="text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 bg-slate-50/50 dark:bg-[#0B0F19] p-4 space-y-2 transition-all group"
            >
              <div className="flex items-center justify-between">
                <Badge variant="amber">ADMIN</Badge>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="font-semibold text-sm text-slate-900 dark:text-white pt-1">
                Queue Health &amp; Similarity Governance
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Monitor BullMQ queue latency, worker status, problem CRUD, and similarity flags.
              </p>
            </button>
          </div>
        </Card>
      </main>
    </div>
  );
}

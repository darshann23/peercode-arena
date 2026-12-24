"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Terminal,
  User as UserIcon,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Badge, Button, Input, useToast } from "@/components/ui/primitives";
import { getDashboardPath, useAuth } from "@/lib/auth-context";
import { Role } from "@/lib/types";

const TYPING_SNIPPETS = [
  {
    title: "Yjs CRDT + Socket.io Sync",
    code: `const yText = doc.getText("code");\nsocket.on("yjs_update", ({ update }) => {\n  Y.applyUpdate(doc, new Uint8Array(update));\n}); // Zero keystroke conflicts`,
  },
  {
    title: "BullMQ Async Sandbox Pipeline",
    code: `await submissionQueue.add("execute", job);\n// QUEUED -> RUNNING -> ACCEPTED (37ms)\nemitVerdict(roomCode, { passed: 4, total: 4 });`,
  },
  {
    title: "Gemini Structured JSON Evaluator",
    code: `const scorecard = await evaluateWithGemini({\n  problem: "LRU Cache",\n  timeComplexity: "O(1)",\n  overallScore: 94\n});`,
  },
];

export function AuthScreen({ initialMode }: { initialMode: "login" | "signup" }) {
  const { user, login, register, demoLogin } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(
    initialMode === "login" ? "candidate@peercode.dev" : ""
  );
  const [password, setPassword] = useState(
    initialMode === "login" ? "Password123!" : ""
  );
  const [role, setRole] = useState<"CANDIDATE" | "INTERVIEWER">("CANDIDATE");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<Role | null>(null);

  // Live typing showcase effect
  const [snippetIdx, setSnippetIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);

  useEffect(() => {
    const activeCode = TYPING_SNIPPETS[snippetIdx].code;
    if (typedLen < activeCode.length) {
      const t = setTimeout(() => setTypedLen((c) => c + 2), 26);
      return () => clearTimeout(t);
    }
    const pause = setTimeout(() => {
      setSnippetIdx((i) => (i + 1) % TYPING_SNIPPETS.length);
      setTypedLen(0);
    }, 2400);
    return () => clearTimeout(pause);
  }, [snippetIdx, typedLen]);

  // Real-time validation
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const passwordValid = password.length >= 6;
  const nameValid = fullName.trim().length >= 2;
  const canSubmit =
    mode === "login"
      ? emailValid && password.length >= 4
      : nameValid && emailValid && passwordValid;

  const switchMode = (next: "login" | "signup") => {
    setMode(next);
    if (next === "login" && !email) {
      setEmail("candidate@peercode.dev");
      setPassword("Password123!");
    } else if (next === "signup" && email === "candidate@peercode.dev") {
      setEmail("");
      setPassword("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const authed =
        mode === "login"
          ? await login(email, password, rememberMe)
          : await register(fullName, email, password, role, rememberMe);

      toast({
        title: mode === "login" ? "Welcome back!" : "Account created!",
        description: `Signed in as ${authed.fullName} (${authed.role})`,
        type: "success",
      });
      router.push(getDashboardPath(authed.role));
    } catch (err) {
      toast({
        title: "Authentication error",
        description: err instanceof Error ? err.message : "Failed to authenticate",
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (targetRole: Role) => {
    setDemoLoading(targetRole);
    try {
      const authed = await demoLogin(targetRole);
      toast({
        title: "Demo session active",
        description: `Logged in as ${authed.fullName} (${authed.role})`,
        type: "success",
      });
      router.push(getDashboardPath(authed.role));
    } catch (err) {
      toast({
        title: "Demo login failed",
        description:
          err instanceof Error ? err.message : "Ensure API server is running on port 4000",
        type: "error",
      });
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F19]">
      <Navbar subtitle={mode === "login" ? "Sign In" : "Create Account"} />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT SHOWCASE: Animated Dark Developer Grid + Floating Code + Live Typing */}
        <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden border-r border-slate-800/80 flex-col justify-between p-10 bg-[#070B14]">
          {/* Glowing Grid Background */}
          <div
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(99,102,241,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.18) 1px, transparent 1px)",
              backgroundSize: "38px 38px",
            }}
          />
          <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-indigo-600/25 blur-[110px]" />
          <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-emerald-500/20 blur-[110px]" />

          <div className="relative z-10 space-y-4">
            <Badge variant="indigo">
              <Sparkles className="h-3 w-3" /> Real-Time Collaborative Engineering
            </Badge>
            <h1 className="text-3xl xl:text-4xl font-bold text-white leading-tight">
              Code Together.{" "}
              <span className="bg-gradient-to-r from-indigo-400 to-emerald-400 bg-clip-text text-transparent">
                Evaluate Smarter.
              </span>
            </h1>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Multi-user Monaco + Yjs rooms, isolated BullMQ code execution, and structured Gemini AI interview scorecards—built for technical portfolios.
            </p>
          </div>

          {/* Floating Animated Code Cards */}
          <div className="relative z-10 space-y-4 my-6">
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="rounded-2xl border border-indigo-500/30 bg-[#0D1322]/90 backdrop-blur-md p-4 shadow-2xl shadow-indigo-500/10"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  <span className="ml-2 text-xs font-mono text-indigo-300">
                    {TYPING_SNIPPETS[snippetIdx].title}
                  </span>
                </div>
                <Badge variant="emerald">LIVE</Badge>
              </div>
              <pre className="text-xs font-mono text-slate-200 min-h-[82px] whitespace-pre-wrap leading-relaxed">
                <code>
                  {TYPING_SNIPPETS[snippetIdx].code.slice(0, typedLen)}
                  <span className="inline-block w-1.5 h-3.5 bg-indigo-400 animate-pulse ml-0.5 align-middle" />
                </code>
              </pre>
            </motion.div>

            <motion.div
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
              className="grid grid-cols-3 gap-3 text-xs"
            >
              <div className="rounded-xl border border-slate-800 bg-[#111827]/90 p-3">
                <div className="font-mono text-indigo-400 font-bold text-base">CRDT</div>
                <div className="text-slate-400 mt-0.5">Yjs conflict-free editing</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#111827]/90 p-3">
                <div className="font-mono text-emerald-400 font-bold text-base">BullMQ</div>
                <div className="text-slate-400 mt-0.5">Async sandbox queue</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#111827]/90 p-3">
                <div className="font-mono text-amber-400 font-bold text-base">RBAC</div>
                <div className="text-slate-400 mt-0.5">3 role workspaces</div>
              </div>
            </motion.div>
          </div>

          <div className="relative z-10 text-xs text-slate-500 flex items-center justify-between">
            <span>Seeded Demo Password: Password123!</span>
            {user && (
              <button
                onClick={() => router.push(getDashboardPath(user.role))}
                className="text-indigo-400 hover:underline font-medium"
              >
                Already signed in as {user.fullName} →
              </button>
            )}
          </div>
        </div>

        {/* RIGHT AUTH PANEL: Tabbed Sign In / Create Account + 3 One-Click Demo Roles */}
        <div className="lg:col-span-6 flex items-center justify-center p-5 sm:p-10">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-md space-y-6"
          >
            {/* Animated Tabbed Switcher */}
            <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 space-y-5 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Code2 className="h-5 w-5 text-indigo-400" />
                  <h2 className="text-lg font-bold text-white">
                    {mode === "login" ? "Sign In to Arena" : "Create Your Account"}
                  </h2>
                </div>
              </div>

              <div className="relative grid grid-cols-2 rounded-xl bg-[#0B0F19] p-1 border border-slate-800">
                {(["login", "signup"] as const).map((tab) => {
                  const active = mode === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => switchMode(tab)}
                      className={`relative z-10 py-2 text-xs font-semibold transition-colors ${
                        active ? "text-white" : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="auth-tab-pill"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                          className="absolute inset-0 -z-10 rounded-lg bg-indigo-600 shadow-sm"
                        />
                      )}
                      {tab === "login" ? "Sign In" : "Create Account"}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.form
                  key={mode}
                  initial={{ opacity: 0, x: mode === "login" ? -8 : 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: mode === "login" ? 8 : -8 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleSubmit}
                  className="space-y-4"
                >
                  {mode === "signup" && (
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-300 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <UserIcon className="h-3.5 w-3.5 text-slate-400" /> Full Name
                        </span>
                        {fullName && (
                          <span
                            className={`text-[10px] ${
                              nameValid ? "text-emerald-400" : "text-amber-400"
                            }`}
                          >
                            {nameValid ? "Looks good" : "Min 2 characters"}
                          </span>
                        )}
                      </label>
                      <Input
                        required
                        placeholder="Alex Rivera"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-slate-400" /> Email Address
                      </span>
                      {email && (
                        <span
                          className={`text-[10px] ${
                            emailValid ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {emailValid ? "Valid email" : "Enter a valid email"}
                        </span>
                      )}
                    </label>
                    <Input
                      type="email"
                      required
                      placeholder="you@peercode.dev"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-slate-400" /> Password
                      </span>
                      {mode === "signup" && password && (
                        <span
                          className={`text-[10px] ${
                            passwordValid ? "text-emerald-400" : "text-amber-400"
                          }`}
                        >
                          {passwordValid ? "Strong enough" : "Min 6 characters"}
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {mode === "signup" && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">
                        Account Role
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: "CANDIDATE", label: "Candidate", desc: "Practice & rooms" },
                            { id: "INTERVIEWER", label: "Interviewer", desc: "Host & score" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setRole(opt.id)}
                            className={`rounded-lg border p-2.5 text-left text-xs transition-all ${
                              role === opt.id
                                ? "border-indigo-500 bg-indigo-500/15 text-white"
                                : "border-slate-800 bg-[#0B0F19] text-slate-400 hover:border-slate-700"
                            }`}
                          >
                            <div className="font-semibold flex items-center justify-between">
                              {opt.label}
                              {role === opt.id && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-indigo-400" />
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">{opt.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs">
                    <label className="inline-flex items-center gap-2 text-slate-400 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-slate-700 bg-[#0B0F19] text-indigo-600 focus:ring-indigo-500"
                      />
                      Remember me on this device
                    </label>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={submitting || !canSubmit}
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    {mode === "login" ? "Sign In" : "Create Account"}
                  </Button>
                </motion.form>
              </AnimatePresence>
            </div>

            {/* 3 Prominent One-Click Demo Login Buttons */}
            <div className="rounded-2xl border border-indigo-500/25 bg-[#111827]/80 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  Instant One-Click Demo Access
                </span>
                <Badge variant="indigo">No Signup Needed</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={demoLoading !== null}
                  onClick={() => handleDemo("CANDIDATE")}
                  className="rounded-xl border border-indigo-500/35 bg-indigo-500/10 hover:bg-indigo-500/20 p-3 text-left transition-all hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    {demoLoading === "CANDIDATE" ? (
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                    ) : (
                      <Terminal className="h-4 w-4 text-indigo-400" />
                    )}
                    <span className="text-[10px] font-mono text-indigo-300">STUDENT</span>
                  </div>
                  <div className="text-xs font-semibold text-white">Try as Candidate</div>
                </button>

                <button
                  type="button"
                  disabled={demoLoading !== null}
                  onClick={() => handleDemo("INTERVIEWER")}
                  className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 p-3 text-left transition-all hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    {demoLoading === "INTERVIEWER" ? (
                      <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                    ) : (
                      <Users className="h-4 w-4 text-emerald-400" />
                    )}
                    <span className="text-[10px] font-mono text-emerald-300">MENTOR</span>
                  </div>
                  <div className="text-xs font-semibold text-white">Try as Interviewer</div>
                </button>

                <button
                  type="button"
                  disabled={demoLoading !== null}
                  onClick={() => handleDemo("ADMIN")}
                  className="rounded-xl border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 p-3 text-left transition-all hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    {demoLoading === "ADMIN" ? (
                      <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                    ) : (
                      <ShieldCheck className="h-4 w-4 text-amber-400" />
                    )}
                    <span className="text-[10px] font-mono text-amber-300">GOV</span>
                  </div>
                  <div className="text-xs font-semibold text-white">Try as Admin</div>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

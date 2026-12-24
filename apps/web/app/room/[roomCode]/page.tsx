"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import * as Y from "yjs";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  FlaskConical,
  GripVertical,
  Loader2,
  Maximize2,
  MessageSquare,
  Pause,
  Pin,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Terminal,
  Timer,
  Type,
  Upload,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { CodeEditor, RemoteCursor } from "@/components/CodeEditor";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { Navbar } from "@/components/Navbar";
import { ScoreCard } from "@/components/ScoreCard";
import {
  Badge,
  Button,
  Input,
  Skeleton,
  Textarea,
  useToast,
} from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { getSocket } from "@/lib/socket";
import { AIScorecard, Room, Submission, TestCaseResult } from "@/lib/types";

interface Participant {
  socketId: string;
  userId: string;
  fullName: string;
  role: string;
  avatarColor: string;
}

interface ChatMessage {
  id: string;
  userId: string;
  fullName: string;
  role: string;
  text: string;
  timestamp: string;
}

export default function CollaborativeRoomPage() {
  const params = useParams<{ roomCode: string }>();
  const roomCode = (params?.roomCode || "PEER-101").toUpperCase();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [leftTab, setLeftTab] = useState<"description" | "cases" | "chat" | "ai">("description");

  // Resizable split-pane width % (desktop)
  const [leftPanePct, setLeftPanePct] = useState(42);
  const draggingSplitRef = useRef(false);

  // Interview Session Timer
  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Code, Editor Font Size & Yjs CRDT state
  const ydocRef = useRef<Y.Doc | null>(null);
  const applyingRemoteRef = useRef(false);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [fontSize, setFontSize] = useState<number>(14);

  // Real-time room presence, cursors, chat & annotations
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [remoteCursors, setRemoteCursors] = useState<Record<string, RemoteCursor>>({});
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [annotations, setAnnotations] = useState<
    Array<{ line: number; comment: string; author: string }>
  >([]);
  const [annLine, setAnnLine] = useState("1");
  const [annComment, setAnnComment] = useState("");

  // Bottom Console + Custom Input state
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [consoleTab, setConsoleTab] = useState<"results" | "custom">("results");
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [customInput, setCustomInput] = useState("");
  const [customOutput, setCustomOutput] = useState<{
    status: string;
    output: string;
    runtimeMs: number;
  } | null>(null);
  const [runningCustom, setRunningCustom] = useState(false);

  const [execState, setExecState] = useState<{
    submissionId: string | null;
    status: string | null;
    runtimeMs: number | null;
    memoryKb: number | null;
    queueLatencyMs: number | null;
    passedCount: number;
    totalCount: number;
    testResults: TestCaseResult[];
  }>({
    submissionId: null,
    status: null,
    runtimeMs: null,
    memoryKb: null,
    queueLatencyMs: null,
    passedCount: 0,
    totalCount: 0,
    testResults: [],
  });
  const [submittingAction, setSubmittingAction] = useState<"run" | "submit" | null>(null);

  // Gemini AI Coach + Scorecard Modal state
  const [explanation, setExplanation] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [scorecard, setScorecard] = useState<AIScorecard | null>(null);
  const [aiProvider, setAiProvider] = useState<string>("");
  const [scorecardModalOpen, setScorecardModalOpen] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!draggingSplitRef.current) return;
      const pct = Math.min(64, Math.max(26, (e.clientX / window.innerWidth) * 100));
      setLeftPanePct(pct);
    };
    const onMouseUp = () => {
      draggingSplitRef.current = false;
    };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, []);

  const loadRoom = useCallback(async () => {
    try {
      const res = await apiFetch<{ room: Room }>(`/api/rooms/${roomCode}`);
      setRoom(res.room);
      setLanguage(res.room.language || "javascript");
      const starter =
        res.room.problem?.starterCode?.[res.room.language || "javascript"] ||
        res.room.problem?.starterCode?.javascript ||
        "";
      setCode((prev) => prev || starter);
      const firstVisible = res.room.problem?.testCases?.find((t) => !t.isHidden);
      if (firstVisible) {
        setCustomInput(firstVisible.inputData);
      }
    } catch (err) {
      toast({
        title: `Room ${roomCode} not found`,
        description: err instanceof Error ? err.message : "Could not load room",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [roomCode, toast]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    void loadRoom();
  }, [user, authLoading, router, loadRoom]);

  // Socket.io + Yjs CRDT wiring
  useEffect(() => {
    if (!user || !room) return;

    const doc = new Y.Doc();
    ydocRef.current = doc;
    const yText = doc.getText("code");
    const socket = getSocket();

    const onRoomInit = (payload: {
      roomCode: string;
      yjsState: number[];
      code: string;
      language: string;
      chat: ChatMessage[];
      participants: Participant[];
    }) => {
      applyingRemoteRef.current = true;
      try {
        if (payload.yjsState && payload.yjsState.length > 0) {
          Y.applyUpdate(doc, new Uint8Array(payload.yjsState));
        }
        const synced = yText.toString() || payload.code;
        if (synced) setCode(synced);
        if (payload.language) setLanguage(payload.language);
        setChatMessages(payload.chat || []);
        setParticipants(payload.participants || []);
      } finally {
        applyingRemoteRef.current = false;
      }
    };

    const onYjsUpdate = (payload: { update: number[] }) => {
      applyingRemoteRef.current = true;
      try {
        Y.applyUpdate(doc, new Uint8Array(payload.update));
        setCode(yText.toString());
      } finally {
        applyingRemoteRef.current = false;
      }
    };

    const onPresence = (list: Participant[]) => setParticipants(list);

    const onCursorUpdate = (cursor: RemoteCursor) => {
      if (cursor.userId === user.id) return;
      setRemoteCursors((prev) => ({ ...prev, [cursor.socketId]: cursor }));
    };

    const onLanguageChanged = (payload: { language: string; code: string }) => {
      setLanguage(payload.language);
      applyingRemoteRef.current = true;
      try {
        doc.transact(() => {
          yText.delete(0, yText.length);
          yText.insert(0, payload.code);
        });
        setCode(payload.code);
      } finally {
        applyingRemoteRef.current = false;
      }
    };

    const onChatMessage = (msg: ChatMessage) => setChatMessages((prev) => [...prev, msg]);

    const onAnnotation = (ann: { line: number; comment: string; author: string }) => {
      setAnnotations((prev) => [ann, ...prev]);
      toast({
        title: `Pinned Note on Line ${ann.line}`,
        description: `${ann.author}: ${ann.comment}`,
        type: "info",
      });
    };

    const onSubmissionStatus = (payload: {
      submissionId: string;
      status: string;
      runtimeMs?: number | null;
      memoryKb?: number | null;
      queueLatencyMs?: number | null;
      passedCount?: number;
      totalCount?: number;
      testResults?: TestCaseResult[];
    }) => {
      setConsoleOpen(true);
      setConsoleTab("results");
      setSelectedCaseIdx(0);
      setExecState((prev) => ({
        submissionId: payload.submissionId,
        status: payload.status,
        runtimeMs: payload.runtimeMs ?? prev.runtimeMs,
        memoryKb: payload.memoryKb ?? prev.memoryKb,
        queueLatencyMs: payload.queueLatencyMs ?? prev.queueLatencyMs,
        passedCount: payload.passedCount ?? prev.passedCount,
        totalCount: payload.totalCount ?? prev.totalCount,
        testResults: payload.testResults ?? prev.testResults,
      }));
      if (payload.status !== "QUEUED" && payload.status !== "RUNNING") {
        setSubmittingAction(null);
        toast({
          title:
            payload.status === "ACCEPTED"
              ? `All ${payload.passedCount}/${payload.totalCount} test cases passed!`
              : `Execution finished: ${payload.status}`,
          description: payload.runtimeMs ? `Runtime: ${payload.runtimeMs} ms` : undefined,
          type: payload.status === "ACCEPTED" ? "success" : "error",
        });
      }
    };

    const handleLocalDocUpdate = (update: Uint8Array) => {
      if (applyingRemoteRef.current) return;
      socket.emit("yjs_update", {
        roomCode,
        update: Array.from(update),
      });
    };
    doc.on("update", handleLocalDocUpdate);

    socket.on("room_init", onRoomInit);
    socket.on("yjs_update", onYjsUpdate);
    socket.on("room_presence", onPresence);
    socket.on("cursor_update", onCursorUpdate);
    socket.on("language_changed", onLanguageChanged);
    socket.on("chat_message", onChatMessage);
    socket.on("code_annotation", onAnnotation);
    socket.on("submission_status", onSubmissionStatus);

    socket.emit("join_room", {
      roomCode,
      user: {
        userId: user.id,
        fullName: user.fullName,
        role: user.role,
        avatarColor: user.avatarColor || "#6366F1",
      },
    });

    return () => {
      doc.off("update", handleLocalDocUpdate);
      socket.off("room_init", onRoomInit);
      socket.off("yjs_update", onYjsUpdate);
      socket.off("room_presence", onPresence);
      socket.off("cursor_update", onCursorUpdate);
      socket.off("language_changed", onLanguageChanged);
      socket.off("chat_message", onChatMessage);
      socket.off("code_annotation", onAnnotation);
      socket.off("submission_status", onSubmissionStatus);
      doc.destroy();
    };
  }, [user, room, roomCode, toast]);

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    const doc = ydocRef.current;
    if (!doc) return;
    const yText = doc.getText("code");
    const current = yText.toString();
    if (current === nextCode) return;

    let start = 0;
    while (start < current.length && start < nextCode.length && current[start] === nextCode[start]) {
      start++;
    }
    let endCurrent = current.length;
    let endNext = nextCode.length;
    while (
      endCurrent > start &&
      endNext > start &&
      current[endCurrent - 1] === nextCode[endNext - 1]
    ) {
      endCurrent--;
      endNext--;
    }

    doc.transact(() => {
      if (endCurrent > start) yText.delete(start, endCurrent - start);
      if (endNext > start) yText.insert(start, nextCode.slice(start, endNext));
    });
  };

  const handleExecute = useCallback(
    async (mode: "run" | "submit") => {
      if (!room?.problem) return;
      setSubmittingAction(mode);
      setConsoleOpen(true);
      setConsoleTab("results");
      setSelectedCaseIdx(0);
      setExecState({
        submissionId: null,
        status: "QUEUED",
        runtimeMs: null,
        memoryKb: null,
        queueLatencyMs: null,
        passedCount: 0,
        totalCount: room.problem.testCases.length,
        testResults: [],
      });

      toast({
        title: mode === "run" ? "Running visible test cases..." : "Code submitted to queue",
        description: "Worker picking up sandbox execution job.",
        type: "info",
      });

      try {
        const res = await apiFetch<{ submission: Submission }>("/api/submissions", {
          method: "POST",
          body: JSON.stringify({
            problemId: room.problem.id,
            roomCode,
            language,
            sourceCode: code,
            explanation,
            mode,
          }),
        });

        const subId = res.submission.id;
        setExecState((prev) => ({ ...prev, submissionId: subId }));

        const pollInterval = setInterval(async () => {
          try {
            const check = await apiFetch<{ submission: Submission }>(
              `/api/submissions/${subId}`
            );
            const s = check.submission;
            setExecState({
              submissionId: s.id,
              status: s.status,
              runtimeMs: s.runtimeMs,
              memoryKb: s.memoryKb,
              queueLatencyMs: s.queueLatencyMs,
              passedCount: s.passedCount,
              totalCount: s.totalCount,
              testResults: s.testResults || [],
            });
            if (s.status !== "QUEUED" && s.status !== "RUNNING") {
              clearInterval(pollInterval);
              setSubmittingAction(null);
            }
          } catch {
            clearInterval(pollInterval);
            setSubmittingAction(null);
          }
        }, 650);
      } catch (err) {
        setSubmittingAction(null);
        toast({
          title: "Execution dispatch failed",
          description: err instanceof Error ? err.message : "Error",
          type: "error",
        });
      }
    },
    [room, roomCode, language, code, explanation, toast]
  );

  const handleRunCustomInput = async () => {
    if (!customInput.trim()) return;
    setRunningCustom(true);
    try {
      const res = await apiFetch<{ status: string; output: string; runtimeMs: number }>(
        "/api/submissions/custom",
        {
          method: "POST",
          body: JSON.stringify({ language, sourceCode: code, customInput }),
        }
      );
      setCustomOutput(res);
      toast({
        title: `Custom run: ${res.status}`,
        description: `Completed in ${res.runtimeMs} ms`,
        type: res.status === "ACCEPTED" ? "success" : "error",
      });
    } catch (err) {
      toast({
        title: "Custom run failed",
        description: err instanceof Error ? err.message : "Invalid input",
        type: "error",
      });
    } finally {
      setRunningCustom(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        if (submittingAction !== null) return;
        void handleExecute(e.shiftKey ? "submit" : "run");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleExecute, submittingAction]);

  const handleResetCode = () => {
    const starter = room?.problem?.starterCode?.[language] || "";
    if (!starter) return;
    handleCodeChange(starter);
    toast({ title: `Reset ${language} code to starter template`, type: "info" });
  };

  const handleCopyRoomLink = () => {
    const url =
      typeof window !== "undefined" ? window.location.href : `/room/${roomCode}`;
    navigator.clipboard.writeText(url);
    toast({
      title: "Room invite link copied",
      description: `Share ${roomCode} with your peer or interviewer`,
      type: "info",
    });
  };

  const handleEvaluateAI = async () => {
    if (!room?.problem) return;
    setAiLoading(true);
    setLeftTab("ai");
    try {
      const res = await apiFetch<{ scorecard: AIScorecard; provider: string }>(
        "/api/ai/evaluate",
        {
          method: "POST",
          body: JSON.stringify({
            problemId: room.problem.id,
            submissionId: execState.submissionId,
            language,
            sourceCode: code,
            explanation,
            status: execState.status || undefined,
          }),
        }
      );
      setScorecard(res.scorecard);
      setAiProvider(res.provider);
      setScorecardModalOpen(true);
      toast({
        title: `AI Scorecard ready (${res.scorecard.overallScore}/100)`,
        description: `Time: ${res.scorecard.timeComplexity} · Space: ${res.scorecard.spaceComplexity}`,
        type: "success",
      });
    } catch (err) {
      toast({
        title: "AI Evaluation failed",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !user) return;
    getSocket().emit("chat_message", {
      roomCode,
      user: { userId: user.id, fullName: user.fullName, role: user.role },
      text: chatInput,
    });
    setChatInput("");
  };

  const handlePinAnnotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annComment.trim() || !user) return;
    getSocket().emit("code_annotation", {
      roomCode,
      line: Math.max(1, Number(annLine) || 1),
      comment: annComment.trim(),
      author: user.fullName,
    });
    setAnnComment("");
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const visibleTestCases = (room?.problem?.testCases || []).filter((tc) => !tc.isHidden);
  const activeCase = execState.testResults[selectedCaseIdx];

  const leftTabs = [
    { id: "description", label: "Description", icon: FileText },
    { id: "cases", label: `Test Cases (${visibleTestCases.length})`, icon: FlaskConical },
    {
      id: "chat",
      label: `Room Chat${chatMessages.length ? ` (${chatMessages.length})` : ""}`,
      icon: MessageSquare,
    },
    { id: "ai", label: "AI Coach", icon: Sparkles },
  ] as const;

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Navbar subtitle={`Room ${roomCode}`} />

      {/* Room Toolbar */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Badge variant="indigo">{roomCode}</Badge>
          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
            {room?.problem?.title || "Loading challenge..."}
          </span>
          {room?.problem && (
            <Badge
              variant={
                room.problem.difficulty === "EASY"
                  ? "emerald"
                  : room.problem.difficulty === "MEDIUM"
                  ? "amber"
                  : "rose"
              }
            >
              {room.problem.difficulty}
            </Badge>
          )}
        </div>

        {/* Timer + Copy Link + Participant Avatars with Online Green Dots */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#111827] px-2.5 py-1 text-xs font-mono">
            <Timer className="h-3.5 w-3.5 text-indigo-400" />
            <span className={secondsLeft < 300 ? "text-amber-400" : "text-slate-200"}>
              {formatTimer(secondsLeft)}
            </span>
            <button
              onClick={() => setTimerRunning((r) => !r)}
              className="ml-1 text-slate-400 hover:text-emerald-400"
              title={timerRunning ? "Pause timer" : "Start interview timer"}
            >
              {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            </button>
            <button
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(45 * 60);
              }}
              className="text-slate-400 hover:text-slate-200"
              title="Reset 45m timer"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          <Button size="sm" variant="outline" onClick={handleCopyRoomLink}>
            <Copy className="h-3.5 w-3.5 text-indigo-400" /> Copy Room Link
          </Button>

          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            {participants.map((p) => {
              const cur = remoteCursors[p.socketId];
              const initials = p.fullName
                .split(" ")
                .map((x) => x[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              return (
                <span
                  key={p.socketId}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 pl-1 pr-2.5 py-0.5 text-[11px] text-slate-200"
                >
                  <span
                    className="relative flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white"
                    style={{ backgroundColor: p.avatarColor || "#6366F1" }}
                  >
                    {initials}
                    <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#0D1322]" />
                  </span>
                  {p.fullName.split(" ")[0]}
                  {cur && (
                    <span className="font-mono text-[10px] text-emerald-400">
                      L{cur.lineNumber}:{cur.column}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Resizable Split-Pane Workspace */}
      {loading || !room ? (
        <div className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-full" />
          <Skeleton className="h-full" />
        </div>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* LEFT PANE */}
          <div
            style={{ "--left-w": `${leftPanePct}%` } as React.CSSProperties}
            className="w-full lg:w-[var(--left-w)] flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F19] min-h-0 shrink-0"
          >
            {/* Animated Tab Underline */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 px-2 pt-1.5 gap-1 overflow-x-auto">
              {leftTabs.map((t) => {
                const Icon = t.icon;
                const active = leftTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setLeftTab(t.id)}
                    className={`relative px-3 py-2 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                      active ? "text-indigo-400" : "text-slate-500 hover:text-slate-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                    {active && (
                      <motion.span
                        layoutId="room-left-tab-underline"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 rounded-full"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {leftTab === "description" && room.problem && (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {room.problem.topicTags.map((tag) => (
                      <Badge key={tag} variant="slate">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <MarkdownRenderer content={room.problem.statementMd} />
                </>
              )}

              {leftTab === "cases" && (
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Visible Sample Test Cases ({visibleTestCases.length})
                  </h4>
                  {visibleTestCases.map((tc, i) => (
                    <div
                      key={tc.id}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] p-3 text-xs space-y-1.5 font-mono"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 font-sans font-semibold">
                          Example {i + 1}
                        </span>
                        <button
                          onClick={() => {
                            setCustomInput(tc.inputData);
                            setConsoleOpen(true);
                            setConsoleTab("custom");
                            toast({
                              title: `Loaded Example ${i + 1} into Custom Input`,
                              type: "info",
                            });
                          }}
                          className="text-[11px] font-sans text-indigo-400 hover:underline"
                        >
                          Load in Console →
                        </button>
                      </div>
                      <div>
                        <span className="text-slate-500">Input: </span>
                        <span className="text-slate-800 dark:text-slate-200 break-all">
                          {tc.inputData}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Output: </span>
                        <span className="text-emerald-400 break-all">{tc.expectedOut}</span>
                      </div>
                      {tc.explanation && (
                        <div className="text-slate-400 font-sans pt-0.5">{tc.explanation}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {leftTab === "ai" && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Your Approach &amp; Complexity Explanation (Optional)
                    </label>
                    <Textarea
                      rows={3}
                      placeholder="Explain your data structures, invariants, and Big-O trade-offs to the AI Coach..."
                      value={explanation}
                      onChange={(e) => setExplanation(e.target.value)}
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={handleEvaluateAI}
                      disabled={aiLoading}
                      className="flex-1"
                      variant="primary"
                    >
                      {aiLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      {aiLoading ? "Evaluating..." : "Evaluate with AI"}
                    </Button>
                    {scorecard && (
                      <Button
                        variant="outline"
                        onClick={() => setScorecardModalOpen(true)}
                        title="Expand Scorecard Modal"
                      >
                        <Maximize2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  {scorecard ? (
                    <ScoreCard scorecard={scorecard} provider={aiProvider} />
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
                      Click <strong>Evaluate with AI</strong> to open your animated Circular Score Gauge, Big-O badges, optimization tips, and interactive follow-up questions.
                    </div>
                  )}
                </div>
              )}

              {leftTab === "chat" && (
                <div className="flex flex-col h-full space-y-3">
                  <form
                    onSubmit={handlePinAnnotation}
                    className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-2.5 space-y-2"
                  >
                    <div className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1.5">
                      <Pin className="h-3 w-3" /> Pin Live Line Annotation
                    </div>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min={1}
                        value={annLine}
                        onChange={(e) => setAnnLine(e.target.value)}
                        className="w-20 font-mono text-xs h-8"
                        placeholder="Line"
                      />
                      <Input
                        value={annComment}
                        onChange={(e) => setAnnComment(e.target.value)}
                        className="flex-1 text-xs h-8"
                        placeholder="e.g. Watch out for empty input..."
                      />
                      <Button type="submit" size="sm" variant="emerald">
                        Pin
                      </Button>
                    </div>
                  </form>

                  {annotations.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase text-emerald-400">
                        Pinned Code Notes ({annotations.length})
                      </div>
                      {annotations.map((a, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2 text-xs"
                        >
                          <span className="font-mono text-emerald-400">Line {a.line}:</span>{" "}
                          {a.comment} <span className="text-slate-500">— {a.author}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex-1 space-y-2 overflow-y-auto min-h-[180px]">
                    {chatMessages.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-8">
                        Real-time room chat is active. Say hello to your peer!
                      </p>
                    ) : (
                      chatMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-indigo-400">
                              {msg.fullName} ({msg.role})
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {new Date(msg.timestamp).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          <p className="text-slate-700 dark:text-slate-200">{msg.text}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleSendChat} className="flex gap-2 pt-2">
                    <Input
                      placeholder="Message your peer or interviewer..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                    />
                    <Button type="submit" size="md">
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* Draggable Split Resize Handle */}
          <div
            onMouseDown={() => {
              draggingSplitRef.current = true;
            }}
            title="Drag to resize panes"
            className="hidden lg:flex w-1.5 cursor-col-resize items-center justify-center bg-slate-800/70 hover:bg-indigo-500/60 transition-colors"
          >
            <GripVertical className="h-4 w-4 text-slate-500" />
          </div>

          {/* RIGHT PANE: Monaco Editor + Font Toggle + Console */}
          <div className="flex-1 flex flex-col bg-[#0B0F19] min-h-0 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#111827] px-3 py-2">
              <div className="flex items-center gap-2">
                <select
                  value={language}
                  onChange={(e) => {
                    const nextLang = e.target.value;
                    setLanguage(nextLang);
                    const starter = room?.problem?.starterCode?.[nextLang] || "";
                    getSocket().emit("language_change", {
                      roomCode,
                      language: nextLang,
                      starterCode: starter,
                    });
                  }}
                  className="h-8 rounded-md border border-slate-700 bg-[#0B0F19] px-2.5 text-xs font-mono text-slate-200"
                >
                  <option value="javascript">JavaScript (Node VM)</option>
                  <option value="python">Python 3</option>
                  <option value="java">Java 17</option>
                  <option value="cpp">C++ 17</option>
                  <option value="sql">SQL</option>
                </select>

                {/* Font Size Toggle */}
                <div className="flex items-center gap-1 rounded-md border border-slate-700 bg-[#0B0F19] px-2 h-8 text-[11px] font-mono text-slate-300">
                  <Type className="h-3 w-3 text-slate-400" />
                  <select
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    aria-label="Editor font size"
                    className="bg-transparent focus:outline-none"
                  >
                    <option value={12}>12px</option>
                    <option value={14}>14px</option>
                    <option value={16}>16px</option>
                    <option value={18}>18px</option>
                  </select>
                </div>

                <button
                  onClick={handleResetCode}
                  title="Reset Starter Code"
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 h-8 text-[11px] text-slate-300 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3 w-3" /> Reset Starter Code
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={submittingAction !== null}
                  onClick={() => handleExecute("run")}
                  title="Run visible cases (Ctrl+Enter)"
                >
                  {submittingAction === "run" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                  Run
                </Button>

                <Button
                  size="sm"
                  variant="emerald"
                  disabled={submittingAction !== null}
                  onClick={() => handleExecute("submit")}
                  title="Submit all cases (Ctrl+Shift+Enter)"
                >
                  {submittingAction === "submit" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Submit
                </Button>

                <Button
                  size="sm"
                  variant="primary"
                  disabled={aiLoading}
                  onClick={handleEvaluateAI}
                >
                  {aiLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Evaluate with AI
                </Button>
              </div>
            </div>

            {/* Monaco Editor */}
            <div className="flex-1 min-h-0">
              <CodeEditor
                value={code}
                language={language}
                fontSize={fontSize}
                onChange={handleCodeChange}
                onCursorMove={(lineNumber, column) => {
                  getSocket().emit("cursor_move", { roomCode, lineNumber, column });
                }}
                remoteCursors={Object.values(remoteCursors)}
                theme="vs-dark"
              />
            </div>

            {/* Bottom Collapsible Interactive Console with Custom Input Box */}
            <div className="border-t border-slate-800 bg-[#111827]">
              <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800/70">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setConsoleOpen(!consoleOpen)}
                    className="flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white"
                  >
                    <Terminal className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Console</span>
                    {execState.status && (
                      <Badge
                        variant={
                          execState.status === "ACCEPTED"
                            ? "emerald"
                            : execState.status === "QUEUED" || execState.status === "RUNNING"
                            ? "indigo"
                            : execState.status === "WRONG_ANSWER" || execState.status === "TLE"
                            ? "amber"
                            : "rose"
                        }
                      >
                        {(execState.status === "QUEUED" || execState.status === "RUNNING") && (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        )}
                        {execState.status}
                      </Badge>
                    )}
                  </button>

                  {consoleOpen && (
                    <div className="flex rounded-md border border-slate-800 bg-[#0B0F19] p-0.5 text-[11px]">
                      <button
                        onClick={() => setConsoleTab("results")}
                        className={`px-2 py-0.5 rounded ${
                          consoleTab === "results"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        Test Results
                      </button>
                      <button
                        onClick={() => setConsoleTab("custom")}
                        className={`px-2 py-0.5 rounded ${
                          consoleTab === "custom"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        Custom Input
                      </button>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setConsoleOpen(!consoleOpen)}
                  className="text-slate-400 hover:text-white flex items-center gap-2 text-[11px]"
                >
                  {execState.runtimeMs !== null && (
                    <span className="font-mono text-slate-400 hidden sm:inline">
                      {execState.runtimeMs} ms
                    </span>
                  )}
                  {consoleOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronUp className="h-4 w-4" />
                  )}
                </button>
              </div>

              {consoleOpen && (
                <div className="max-h-56 overflow-y-auto p-3 space-y-3 text-xs">
                  {consoleTab === "results" ? (
                    !execState.status ? (
                      <p className="text-slate-500 font-mono">
                        Press Run (Ctrl+Enter) or Submit (Ctrl+Shift+Enter) to dispatch code to the async worker queue.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          <span className="rounded bg-emerald-500/15 text-emerald-300 px-2 py-0.5">
                            1. QUEUED
                          </span>
                          <span className="text-slate-600">→</span>
                          <span
                            className={`rounded px-2 py-0.5 ${
                              execState.status !== "QUEUED"
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-indigo-500/20 text-indigo-300 animate-pulse"
                            }`}
                          >
                            2. RUNNING
                          </span>
                          <span className="text-slate-600">→</span>
                          <span
                            className={`rounded px-2 py-0.5 ${
                              execState.status === "ACCEPTED"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : execState.status === "QUEUED" || execState.status === "RUNNING"
                                ? "bg-slate-800 text-slate-500"
                                : "bg-amber-500/20 text-amber-300"
                            }`}
                          >
                            3.{" "}
                            {execState.status === "QUEUED" || execState.status === "RUNNING"
                              ? "VERDICT"
                              : `${execState.status} (${execState.passedCount}/${execState.totalCount})`}
                          </span>
                        </div>

                        {execState.testResults.length > 0 && (
                          <>
                            <div className="flex flex-wrap gap-1.5">
                              {execState.testResults.map((tr, idx) => (
                                <button
                                  key={tr.testCaseId}
                                  onClick={() => setSelectedCaseIdx(idx)}
                                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                                    selectedCaseIdx === idx
                                      ? "border-indigo-500 bg-indigo-500/20 text-white"
                                      : tr.passed
                                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                      : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                                  }`}
                                >
                                  {tr.passed ? (
                                    <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                                  ) : (
                                    <XCircle className="h-3 w-3 text-rose-400" />
                                  )}
                                  Case {tr.index}
                                  {tr.isHidden ? " 🔒" : ""}
                                </button>
                              ))}
                            </div>

                            {activeCase && (
                              <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-3 font-mono text-[11px] space-y-1">
                                {activeCase.isHidden ? (
                                  <div
                                    className={
                                      activeCase.passed ? "text-emerald-300" : "text-rose-300"
                                    }
                                  >
                                    Hidden Test Result: {activeCase.actual}
                                  </div>
                                ) : (
                                  <>
                                    <div className="text-slate-300 break-all">
                                      <span className="text-slate-500">Input: </span>
                                      {activeCase.input}
                                    </div>
                                    <div className="text-emerald-300 break-all">
                                      <span className="text-slate-500">Expected: </span>
                                      {activeCase.expected}
                                    </div>
                                    <div
                                      className={`break-all ${
                                        activeCase.passed ? "text-slate-200" : "text-rose-300"
                                      }`}
                                    >
                                      <span className="text-slate-500">Actual: </span>
                                      {activeCase.actual}
                                    </div>
                                  </>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Textarea
                          rows={2}
                          value={customInput}
                          onChange={(e) => setCustomInput(e.target.value)}
                          placeholder='Enter JSON args e.g. {"nums":[2,7,11,15],"target":9}'
                          className="font-mono text-xs flex-1"
                        />
                        <Button
                          size="sm"
                          variant="emerald"
                          disabled={runningCustom}
                          onClick={handleRunCustomInput}
                          className="shrink-0 self-end sm:self-stretch"
                        >
                          {runningCustom ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                          Run Custom
                        </Button>
                      </div>
                      {customOutput && (
                        <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-2.5 font-mono text-[11px] flex items-center justify-between gap-2">
                          <span
                            className={
                              customOutput.status === "ACCEPTED"
                                ? "text-emerald-300 break-all"
                                : "text-rose-300 break-all"
                            }
                          >
                            Output: {customOutput.output}
                          </span>
                          <span className="text-slate-500 shrink-0">
                            {customOutput.runtimeMs} ms
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Scorecard Pop-In Modal */}
      <AnimatePresence>
        {scorecardModalOpen && scorecard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
            onClick={() => setScorecardModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-indigo-500/40 bg-[#111827] shadow-2xl p-5 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-indigo-400">
                  AI Mock Interview Evaluation · {room?.problem?.title}
                </span>
                <button
                  onClick={() => setScorecardModalOpen(false)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ScoreCard scorecard={scorecard} provider={aiProvider} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

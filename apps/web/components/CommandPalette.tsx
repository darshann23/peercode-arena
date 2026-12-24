"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Code2,
  Command,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Terminal,
  Users,
  X,
} from "lucide-react";
import { getDashboardPath, useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";
import { Problem, Role, Room } from "@/lib/types";
import { Badge, useToast } from "./ui/primitives";

export function CommandPalette({
  open,
  onClose,
  dark,
  onToggleTheme,
}: {
  open: boolean;
  onClose: () => void;
  dark: boolean;
  onToggleTheme: () => void;
}) {
  const { user, demoLogin } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  const [problems, setProblems] = useState<Problem[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    if (user) {
      Promise.all([
        apiFetch<{ problems: Problem[] }>("/api/problems").catch(() => ({ problems: [] })),
        apiFetch<{ rooms: Room[] }>("/api/rooms").catch(() => ({ rooms: [] })),
      ]).then(([pRes, rRes]) => {
        setProblems(pRes.problems);
        setRooms(rRes.rooms);
      });
    }
  }, [open, user]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleSwitchRole = async (role: Role) => {
    try {
      const next = await demoLogin(role);
      toast({
        title: `Switched to ${role}`,
        description: `Signed in as ${next.fullName}`,
        type: "success",
      });
      onClose();
      router.push(getDashboardPath(next.role));
    } catch {
      onClose();
      router.push("/login");
    }
  };

  const handleQuickSolve = async (prob: Problem) => {
    try {
      const res = await apiFetch<{ room: Room }>("/api/rooms", {
        method: "POST",
        body: JSON.stringify({
          title: `Quick Session: ${prob.title}`,
          problemId: prob.id,
          language: "javascript",
          status: "ACTIVE",
        }),
      });
      toast({
        title: `Created room ${res.room.roomCode}`,
        description: `Opening ${prob.title}`,
        type: "success",
      });
      onClose();
      router.push(`/room/${res.room.roomCode}`);
    } catch {
      onClose();
      router.push("/login");
    }
  };

  const filteredRooms = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rooms.slice(0, 4);
    return rooms.filter(
      (r) =>
        r.roomCode.toLowerCase().includes(q) ||
        (r.title || "").toLowerCase().includes(q) ||
        (r.problem?.title || "").toLowerCase().includes(q)
    );
  }, [rooms, query]);

  const filteredProblems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return problems.slice(0, 5);
    return problems.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.topicTags.some((t) => t.toLowerCase().includes(q))
    );
  }, [problems, query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm pt-20 px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.16 }}
            className="w-full max-w-xl rounded-2xl border border-slate-700/80 bg-[#111827] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3">
              <Search className="h-4 w-4 text-indigo-400 shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a room, problem, switch dashboard, or toggle theme..."
                className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                onClick={onClose}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-3 space-y-4">
              {/* Quick Actions: Theme + Role Switcher */}
              <div className="space-y-1.5">
                <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Actions &amp; Dashboards
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    onClick={() => handleSwitchRole("CANDIDATE")}
                    className="flex items-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-2 text-xs text-slate-100 transition-colors"
                  >
                    <Terminal className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Candidate</span>
                  </button>
                  <button
                    onClick={() => handleSwitchRole("INTERVIEWER")}
                    className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-2 text-xs text-slate-100 transition-colors"
                  >
                    <Users className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Interviewer</span>
                  </button>
                  <button
                    onClick={() => handleSwitchRole("ADMIN")}
                    className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-2 text-xs text-slate-100 transition-colors"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
                    <span>Admin</span>
                  </button>
                  <button
                    onClick={() => {
                      onToggleTheme();
                      toast({
                        title: dark ? "Switched to Light Mode" : "Switched to Dark Mode",
                        type: "info",
                      });
                    }}
                    className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 px-3 py-2 text-xs text-slate-100 transition-colors"
                  >
                    {dark ? (
                      <Sun className="h-3.5 w-3.5 text-amber-300" />
                    ) : (
                      <Moon className="h-3.5 w-3.5 text-indigo-400" />
                    )}
                    <span>{dark ? "Light UI" : "Dark UI"}</span>
                  </button>
                </div>
              </div>

              {/* Live Rooms */}
              {filteredRooms.length > 0 && (
                <div className="space-y-1">
                  <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Collaborative Rooms
                  </div>
                  {filteredRooms.map((rm) => (
                    <button
                      key={rm.id}
                      onClick={() => {
                        onClose();
                        router.push(`/room/${rm.roomCode}`);
                      }}
                      className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-slate-800/70 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono font-semibold text-indigo-400">
                          {rm.roomCode}
                        </span>
                        <span className="text-slate-200 truncate">
                          {rm.problem?.title || rm.title}
                        </span>
                      </div>
                      <Badge variant={rm.status === "ACTIVE" ? "emerald" : "slate"}>
                        {rm.status}
                      </Badge>
                    </button>
                  ))}
                </div>
              )}

              {/* Problems */}
              {filteredProblems.length > 0 && (
                <div className="space-y-1">
                  <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Launch Problem in New Live Room
                  </div>
                  {filteredProblems.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleQuickSolve(p)}
                      className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-slate-800/70 transition-colors group"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Code2 className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-400" />
                        <span className="text-slate-200 truncate">{p.title}</span>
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
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-indigo-400" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-slate-800 bg-[#0B0F19] px-4 py-2 flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <Command className="h-3 w-3" /> Ctrl+K / Cmd+K anywhere
              </span>
              <span>ESC to close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

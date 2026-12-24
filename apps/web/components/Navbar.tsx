"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Code2,
  Command,
  LayoutDashboard,
  LogOut,
  Moon,
  Search,
  Shield,
  Sparkles,
  Sun,
  Terminal,
  Users,
} from "lucide-react";
import { getDashboardPath, useAuth } from "@/lib/auth-context";
import { Role } from "@/lib/types";
import { CommandPalette } from "./CommandPalette";
import { Badge, Button, useToast } from "./ui/primitives";

interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: "Live Room PEER-101 Active",
    detail: "Two Sum collaborative session ready with Yjs CRDT sync.",
    time: "2m ago",
    unread: true,
  },
  {
    id: "n2",
    title: "AI Scorecard Evaluated",
    detail: "Course Schedule submission scored 91/100 (O(V+E)).",
    time: "18m ago",
    unread: true,
  },
  {
    id: "n3",
    title: "Worker Sandbox Healthy",
    detail: "Async execution queue running with <40ms dispatch latency.",
    time: "1h ago",
    unread: false,
  },
];

export function Navbar({ subtitle }: { subtitle?: string }) {
  const { user, demoLogin, logout } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [dark, setDark] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  const quickSwitchRole = async (role: Role) => {
    setProfileOpen(false);
    try {
      const switched = await demoLogin(role);
      toast({
        title: `Switched to ${role}`,
        description: `Active persona: ${switched.fullName}`,
        type: "success",
      });
      router.push(getDashboardPath(switched.role));
    } catch (err) {
      toast({
        title: "Role switch failed",
        description: err instanceof Error ? err.message : "Error",
        type: "error",
      });
    }
  };

  const unreadCount = notifications.filter((n) => n.unread).length;
  const roleBadgeVariant =
    user?.role === "ADMIN"
      ? "amber"
      : user?.role === "INTERVIEWER"
      ? "emerald"
      : "indigo";

  const initials = (user?.fullName || "PA")
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800/80 bg-white/85 dark:bg-[#0B0F19]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={user ? getDashboardPath(user.role) : "/"}
              className="flex items-center gap-2.5 group shrink-0"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm shadow-indigo-500/30 group-hover:bg-indigo-500 transition-colors">
                <Code2 className="h-4 w-4" />
              </div>
              <div>
                <span className="font-bold tracking-tight text-slate-900 dark:text-white text-sm sm:text-base">
                  PeerCode <span className="text-indigo-500">Arena</span>
                </span>
                {subtitle && (
                  <span className="hidden lg:inline-block ml-2 text-xs text-slate-500 dark:text-slate-400">
                    / {subtitle}
                  </span>
                )}
              </div>
            </Link>

            {/* Cmd/Ctrl+K Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden md:flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#111827] px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:border-indigo-500/50 hover:text-slate-200 transition-colors"
            >
              <Search className="h-3.5 w-3.5 text-indigo-400" />
              <span>Jump to problem, room, or theme...</span>
              <kbd className="ml-2 inline-flex items-center gap-0.5 rounded border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-mono">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile Cmd+K */}
            <button
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              className="md:hidden flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Theme Switcher */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Live Notification Bell Dropdown */}
            {user && (
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-500 text-[9px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden z-50"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-3.5 py-2.5">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-indigo-400" /> Notifications
                        </span>
                        <button
                          onClick={() =>
                            setNotifications((prev) =>
                              prev.map((n) => ({ ...n, unread: false }))
                            )
                          }
                          className="text-[11px] text-indigo-400 hover:underline flex items-center gap-1"
                        >
                          <CheckCheck className="h-3 w-3" /> Mark all read
                        </button>
                      </div>
                      <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-72 overflow-y-auto">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => {
                              setNotifications((prev) =>
                                prev.map((x) => (x.id === n.id ? { ...x, unread: false } : x))
                              );
                              setNotifOpen(false);
                              router.push("/room/PEER-101");
                            }}
                            className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-start gap-2.5"
                          >
                            <span
                              className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                                n.unread ? "bg-indigo-500" : "bg-slate-600"
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                                  {n.title}
                                </span>
                                <span className="text-[10px] text-slate-500 shrink-0">
                                  {n.time}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {n.detail}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* User Profile Dropdown */}
            {user ? (
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => {
                    setProfileOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] pl-1.5 pr-2.5 py-1 hover:border-indigo-500/50 transition-colors"
                >
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: user.avatarColor || "#6366F1" }}
                  >
                    {initials}
                  </span>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200 hidden sm:inline">
                    {user.fullName}
                  </span>
                  <Badge variant={roleBadgeVariant}>{user.role}</Badge>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden z-50"
                    >
                      <div className="border-b border-slate-200 dark:border-slate-800 px-3.5 py-3">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">
                          {user.fullName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                      </div>

                      <div className="p-1.5 space-y-0.5 text-xs">
                        <Link
                          href={getDashboardPath(user.role)}
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <LayoutDashboard className="h-3.5 w-3.5 text-indigo-400" />
                          My Dashboard
                        </Link>

                        <div className="px-2.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Switch Demo Role
                        </div>
                        <button
                          onClick={() => quickSwitchRole("CANDIDATE")}
                          className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Terminal className="h-3.5 w-3.5 text-indigo-400" /> Candidate
                        </button>
                        <button
                          onClick={() => quickSwitchRole("INTERVIEWER")}
                          className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Users className="h-3.5 w-3.5 text-emerald-400" /> Interviewer
                        </button>
                        <button
                          onClick={() => quickSwitchRole("ADMIN")}
                          className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Shield className="h-3.5 w-3.5 text-amber-400" /> Admin
                        </button>
                      </div>

                      <div className="border-t border-slate-200 dark:border-slate-800 p-1.5">
                        <button
                          onClick={() => {
                            setProfileOpen(false);
                            logout();
                          }}
                          className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
                        >
                          <LogOut className="h-3.5 w-3.5" /> Logout
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button size="sm">Sign Up</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        dark={dark}
        onToggleTheme={toggleTheme}
      />
    </>
  );
}

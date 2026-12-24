"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, getStoredToken, setStoredToken } from "./api";
import { Role, User } from "./types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<User>;
  register: (
    fullName: string,
    email: string,
    password: string,
    role: "CANDIDATE" | "INTERVIEWER",
    rememberMe?: boolean
  ) => Promise<User>;
  demoLogin: (role: Role) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getDashboardPath(role: Role): string {
  switch (role) {
    case "INTERVIEWER":
      return "/dashboard/interviewer";
    case "ADMIN":
      return "/dashboard/admin";
    default:
      return "/dashboard/candidate";
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refreshMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: User }>("/api/auth/me");
      setUser(data.user);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const login = async (
    email: string,
    password: string,
    rememberMe = true
  ): Promise<User> => {
    const data = await apiFetch<{ token: string; user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token, rememberMe);
    setUser(data.user);
    return data.user;
  };

  const register = async (
    fullName: string,
    email: string,
    password: string,
    role: "CANDIDATE" | "INTERVIEWER",
    rememberMe = true
  ): Promise<User> => {
    const data = await apiFetch<{ token: string; user: User }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ fullName, email, password, role }),
    });
    setStoredToken(data.token, rememberMe);
    setUser(data.user);
    return data.user;
  };

  const demoLogin = async (role: Role): Promise<User> => {
    const data = await apiFetch<{ token: string; user: User }>("/api/auth/demo", {
      method: "POST",
      body: JSON.stringify({ role }),
    });
    setStoredToken(data.token, true);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, demoLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

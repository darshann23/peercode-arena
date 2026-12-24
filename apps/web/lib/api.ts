const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("peercode_token") || sessionStorage.getItem("peercode_token");
}

export function setStoredToken(token: string | null, rememberMe = true): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("peercode_token");
  sessionStorage.removeItem("peercode_token");
  if (token) {
    if (rememberMe) {
      localStorage.setItem("peercode_token", token);
    } else {
      sessionStorage.setItem("peercode_token", token);
    }
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) errMsg = data.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(errMsg);
  }

  return res.json() as Promise<T>;
}

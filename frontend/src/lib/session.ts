import type { Role } from "@/types";
import { KEYS } from "@/lib/storage";

const SESSION_KEY = "tc.auth";

export interface SessionUser { id: number | null; name: string; email: string; role: Role }
export interface Session { token: string | null; user: SessionUser }

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY) ?? window.sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export const getToken = (): string | null => getSession()?.token ?? null;

export function clearSession(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.sessionStorage.removeItem(SESSION_KEY);
    for (const key of [KEYS.search, KEYS.truck, KEYS.booking, KEYS.request]) window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** "Remember me" keeps the session across browser restarts; otherwise it lasts for the tab. */
export function setSession(session: Session, remember = true): void {
  clearSession();
  try {
    (remember ? window.localStorage : window.sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    /* ignore */
  }
}

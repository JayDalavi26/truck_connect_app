import type { Role } from "@/types";
import { KEYS } from "./storage.ts";

const SESSION_KEY = "tc.auth";

export interface SessionUser { id: number | null; name: string; email: string; role: Role }
export interface Session { token: string | null; user: SessionUser; expiresAt?: number }

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const tab = window.sessionStorage.getItem(SESSION_KEY);
    const raw = tab ?? window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as Session;
    if (session.expiresAt !== undefined && session.expiresAt <= Date.now()) return null;
    if (!tab) window.sessionStorage.setItem(SESSION_KEY, raw);
    return session;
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

/** Each tab keeps its login; remembered sessions can be restored for up to 24 hours. */
export function setSession(session: Session, remember = true): void {
  try {
    const stored = JSON.stringify({ ...session, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
    window.sessionStorage.setItem(SESSION_KEY, stored);
    if (remember) window.localStorage.setItem(SESSION_KEY, stored);
    for (const key of [KEYS.search, KEYS.truck, KEYS.booking, KEYS.request]) window.localStorage.removeItem(key);
  } catch {
    throw new Error("Could not save your login session. Allow browser storage and try again.");
  }
}

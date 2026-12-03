import { useSyncExternalStore } from "react";

export const appRoles = ["customer", "company", "landlord", "driver"] as const;
export type AppRole = (typeof appRoles)[number];
export type UserRole = AppRole | "admin";

export type SessionUser = {
  id: string;
  name: string;
  role: UserRole;
};

const sessionKey = "sia_session";
const sessionChangeEvent = "sia-session-change";
export type SessionSnapshot = { ready: boolean; session: SessionUser | null };
const serverSnapshot: SessionSnapshot = { ready: false, session: null };
let browserSnapshot: SessionSnapshot = serverSnapshot;

function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || appRoles.includes(value as AppRole);
}

export function getSession(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const value = window.sessionStorage.getItem(sessionKey);
  if (!value) return null;

  try {
    const parsed: unknown = JSON.parse(value);
    if (
      parsed &&
      typeof parsed === "object" &&
      "id" in parsed &&
      typeof parsed.id === "string" &&
      "name" in parsed &&
      typeof parsed.name === "string" &&
      "role" in parsed &&
      isUserRole(parsed.role)
    ) {
      return { id: parsed.id, name: parsed.name, role: parsed.role };
    }
  } catch {
    window.sessionStorage.removeItem(sessionKey);
    return null;
  }

  window.sessionStorage.removeItem(sessionKey);
  return null;
}

export function setSession(user: SessionUser): void {
  if (typeof window === "undefined") {
    throw new Error("A browser session is required to sign in.");
  }
  window.sessionStorage.setItem(sessionKey, JSON.stringify(user));
  browserSnapshot = { ready: true, session: user };
  window.dispatchEvent(new Event(sessionChangeEvent));
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  if (!window.sessionStorage.getItem(sessionKey)) return;
  window.sessionStorage.removeItem(sessionKey);
  browserSnapshot = { ready: true, session: null };
  window.dispatchEvent(new Event(sessionChangeEvent));
}

function subscribeToSession(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const notify = () => {
    browserSnapshot = serverSnapshot;
    listener();
  };
  window.addEventListener(sessionChangeEvent, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(sessionChangeEvent, notify);
    window.removeEventListener("storage", notify);
  };
}

function getBrowserSnapshot(): SessionSnapshot {
  if (typeof window === "undefined") return serverSnapshot;
  if (!browserSnapshot.ready) {
    browserSnapshot = { ready: true, session: getSession() };
  }
  return browserSnapshot;
}

export function useSessionSnapshot(): SessionSnapshot {
  return useSyncExternalStore(subscribeToSession, getBrowserSnapshot, () => serverSnapshot);
}

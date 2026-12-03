import { useSyncExternalStore } from "react";

export const appRoles = ["customer", "company", "landlord", "driver"] as const;
export type AppRole = (typeof appRoles)[number];
export type UserRole = AppRole | "admin";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isMainAdmin: boolean;
};

const sessionKey = "sia_session";
const sessionChangeEvent = "sia-session-change";
export type SessionSnapshot = { ready: boolean; session: SessionUser | null };
const serverSnapshot: SessionSnapshot = { ready: false, session: null };
let browserSnapshot: SessionSnapshot = serverSnapshot;

function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || appRoles.includes(value as AppRole);
}

function isSessionUser(value: unknown): value is SessionUser {
  return (
    value !== null &&
    typeof value === "object" &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "email" in value &&
    typeof value.email === "string" &&
    "role" in value &&
    isUserRole(value.role) &&
    "isMainAdmin" in value &&
    typeof value.isMainAdmin === "boolean"
  );
}

export function getSession(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(sessionKey);
  if (!value) return null;

  try {
    const parsed: unknown = JSON.parse(value);
    if (isSessionUser(parsed)) {
      return {
        id: parsed.id,
        name: parsed.name,
        email: parsed.email,
        role: parsed.role,
        isMainAdmin: parsed.isMainAdmin,
      };
    }
  } catch {
    window.localStorage.removeItem(sessionKey);
    return null;
  }

  window.localStorage.removeItem(sessionKey);
  return null;
}

export function setSession(user: SessionUser): void {
  if (typeof window === "undefined") {
    throw new Error("A browser session is required to sign in.");
  }
  const session: SessionUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isMainAdmin: user.isMainAdmin,
  };
  window.localStorage.setItem(sessionKey, JSON.stringify(session));
  browserSnapshot = { ready: true, session };
  window.dispatchEvent(new Event(sessionChangeEvent));
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(sessionKey);
  browserSnapshot = { ready: true, session: null };
  window.dispatchEvent(new Event(sessionChangeEvent));
}

function subscribeToSession(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const notify = () => {
    browserSnapshot = { ready: true, session: getSession() };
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

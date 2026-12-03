"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { authenticateAccount, registerAccount } from "@/lib/local-db";
import {
  appRoles,
  clearSession,
  getSession,
  setSession,
  type UserRole,
} from "@/lib/local-auth";
import InstallAppButton from "./install-app-button";

const roleNames: Record<UserRole, string> = {
  customer: "SIA Customer",
  company: "SIA Company",
  landlord: "SIA Landlord",
  driver: "SIA Driver",
  admin: "SIA Admin",
};

const roleLabels: Record<UserRole, string> = {
  customer: "Customer",
  company: "Company",
  landlord: "Landlord",
  driver: "Driver",
  admin: "Admin",
};

const signupRoles: UserRole[] = [...appRoles, "admin"];

function dashboardPath(role: UserRole): string {
  return role === "admin" ? "/admin" : `/${role}`;
}

export default function RoleAuthScreen({ role }: { role: UserRole }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signupRole, setSignupRole] = useState<UserRole>(role);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const session = getSession();
    if (session?.role === role) {
      router.replace(dashboardPath(session.role));
    } else if (session) {
      clearSession();
    }
  }, [role, router]);

  function chooseMode(nextMode: "login" | "signup") {
    setMode(nextMode);
    setMessage("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      if (mode === "signup") {
        await registerAccount(signupRole, fullName, email, password);
        setMode("login");
        setPassword("");
        setShowPassword(false);
        setMessage("Account Created, Now Login");
        return;
      }

      const user = await authenticateAccount(email, password);
      if (!user) {
        setMessage("Wrong email or password");
        return;
      }
      setSession(user);
      router.replace(dashboardPath(user.role));
    } catch (error) {
      console.error("Could not complete local SIA account authentication.", error);
      setMessage(error instanceof Error ? error.message : "Unable to continue. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={`auth-page auth-${role}`}>
      <section className="auth-card">
        <div className="auth-top-actions">
          <Link className="auth-back-link" href="/download">
            <ArrowLeft size={16} aria-hidden="true" />
            All SIA apps
          </Link>
          {role !== "admin" && <InstallAppButton appName={roleNames[role]} />}
        </div>
        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button
            aria-selected={mode === "login"}
            className={mode === "login" ? "active" : ""}
            onClick={() => chooseMode("login")}
            role="tab"
            type="button"
          >
            Login
          </button>
          <button
            aria-selected={mode === "signup"}
            className={mode === "signup" ? "active" : ""}
            onClick={() => chooseMode("signup")}
            role="tab"
            type="button"
          >
            Create Account / Sign Up
          </button>
        </div>
        <div className="auth-brand-mark"><ShieldCheck size={24} aria-hidden="true" /></div>
        <p className="auth-eyebrow">{roleNames[role]}</p>
        <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="auth-description">
          {mode === "login"
            ? "Log in with the email and password for your SIA account."
            : "Create an account to start using your SIA app."}
        </p>
        <form className="auth-form" onSubmit={submit}>
          {mode === "signup" && (
            <label>
              Full Name
              <input
                autoComplete="name"
                maxLength={100}
                onChange={(event) => setFullName(event.target.value)}
                required
                value={fullName}
              />
            </label>
          )}
          <label>
            Email
            <input
              autoComplete="email"
              maxLength={254}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label>
            Password
            <span className="password-input-wrap">
              <input
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                maxLength={256}
                minLength={mode === "signup" ? 10 : undefined}
                onChange={(event) => setPassword(event.target.value)}
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                className="password-visibility"
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((shown) => !shown)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </span>
            {mode === "signup" && (
              <small>
                {signupRole === "admin"
                  ? "At least 10 characters, including a letter, a number, and a symbol."
                  : "Use at least 10 characters."}
              </small>
            )}
          </label>
          {mode === "signup" && (
            <label>
              Role
              <select
                onChange={(event) => {
                  const selectedRole = signupRoles.find((option) => option === event.target.value);
                  if (selectedRole) setSignupRole(selectedRole);
                }}
                value={signupRole}
              >
                {signupRoles.map((signupRole) => (
                  <option key={signupRole} value={signupRole}>{roleLabels[signupRole]}</option>
                ))}
              </select>
            </label>
          )}
          <button className="auth-submit" disabled={busy} type="submit">
            {busy ? "Please wait..." : mode === "signup" ? "Create Account" : "Login"}
          </button>
        </form>
        {message && <p className="auth-message" role="alert">{message}</p>}
        <p className="auth-setup-note">Your account is stored locally in this browser.</p>
      </section>
    </main>
  );
}

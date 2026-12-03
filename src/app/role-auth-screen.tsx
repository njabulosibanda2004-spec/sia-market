"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { authenticateAccount } from "@/lib/local-db";
import { clearSession, getSession, setSession, type AppRole } from "@/lib/local-auth";
import InstallAppButton from "./install-app-button";

const roleNames: Record<AppRole, string> = {
  customer: "SIA Customer",
  company: "SIA Company",
  landlord: "SIA Landlord",
  driver: "SIA Driver",
};

export default function RoleAuthScreen({ role }: { role: AppRole }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const session = getSession();
    if (session?.role === role) {
      router.replace(`/${role}`);
    } else if (session) {
      clearSession();
    }
  }, [role, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      const user = await authenticateAccount(role, name, password);
      if (!user) {
        setMessage("Wrong name or password");
        return;
      }
      setSession(user);
      router.replace(`/${role}`);
    } catch (error) {
      console.error("Could not sign in to the local SIA account.", error);
      setMessage(error instanceof Error ? error.message : "Unable to log in. Please try again.");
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
          <InstallAppButton appName={roleNames[role]} />
        </div>
        <div className="auth-brand-mark"><ShieldCheck size={24} aria-hidden="true" /></div>
        <p className="auth-eyebrow">{roleNames[role]}</p>
        <h1>Welcome back</h1>
        <p className="auth-description">
          Sign in with the name and password provided by your SIA administrator.
        </p>
        <form className="auth-form" onSubmit={submit}>
          <label>
            Name
            <input
              autoComplete="username"
              maxLength={80}
              onChange={(event) => setName(event.target.value)}
              required
              value={name}
            />
          </label>
          <label>
            Password
            <span className="password-input-wrap">
              <input
                autoComplete="current-password"
                maxLength={256}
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
          </label>
          <button className="auth-submit" disabled={busy} type="submit">
            {busy ? "Signing in..." : "Login"}
          </button>
        </form>
        {message && <p className="auth-message" role="alert">{message}</p>}
        <p className="auth-setup-note">Accounts are created and managed by the SIA Admin.</p>
      </section>
    </main>
  );
}

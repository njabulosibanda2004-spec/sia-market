"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { demoUsers } from "@/data/mockData";
import { rolePaths, saveCurrentUser, type DemoRole, type DemoUser } from "@/lib/demo-store";

const signupRoles: DemoRole[] = ["customer", "landlord", "driver", "company"];

const roleLabels: Record<DemoRole, string> = {
  customer: "Customer",
  landlord: "Landlord",
  driver: "Driver",
  company: "Company",
};

function roleFromEmail(email: string): DemoRole {
  const normalizedEmail = email.toLowerCase();
  if (normalizedEmail.includes("landlord")) return "landlord";
  if (normalizedEmail.includes("driver")) return "driver";
  if (normalizedEmail.includes("company")) return "company";
  return "customer";
}

function userFromEmail(email: string, role: DemoRole, name?: string, useDemoAccount = false): DemoUser {
  const normalizedEmail = email.trim().toLowerCase();
  const demoUser = demoUsers.find((user) => user.email === normalizedEmail);
  const defaultName = normalizedEmail.split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || roleLabels[role];

  return {
    id: useDemoAccount && demoUser ? demoUser.id : `user-${encodeURIComponent(normalizedEmail)}`,
    name: name?.trim() || (useDemoAccount ? demoUser?.name : undefined) || defaultName,
    email: normalizedEmail,
    role,
  };
}

export default function RoleAuthScreen({ role }: { role: DemoRole }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [selectedRole, setSelectedRole] = useState<DemoRole | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const normalizedEmail = email.trim().toLowerCase();
    const accountRole = mode === "signup" ? selectedRole : roleFromEmail(normalizedEmail);
    if (!accountRole) {
      setMessage("Choose an account type to create your demo account.");
      return;
    }

    try {
      const user = userFromEmail(
        normalizedEmail,
        accountRole,
        mode === "signup" ? fullName : undefined,
        mode === "login",
      );
      saveCurrentUser(user);
      router.push(rolePaths[user.role]);
    } catch {
      setMessage("Could not save your demo account. Check that browser storage is enabled.");
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-top-actions">
          <Link className="auth-back-link" href="/">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to marketplace
          </Link>
          <span className="portfolio-brand-mark">S</span>
        </div>
        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button
            aria-selected={mode === "login"}
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setMessage("");
            }}
            role="tab"
            type="button"
          >
            Login
          </button>
          <button
            aria-selected={mode === "signup"}
            className={mode === "signup" ? "active" : ""}
            onClick={() => {
              setMode("signup");
              setMessage("");
            }}
            role="tab"
            type="button"
          >
            Sign up
          </button>
        </div>
        <p className="auth-eyebrow">SIA MARKET · DEMO ACCOUNT</p>
        <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="auth-description">
          {mode === "login"
            ? `Log in to your ${roleLabels[role].toLowerCase()} dashboard. Any email and password will work.`
            : "Choose the kind of account you want to explore."}
        </p>

        <form className="auth-form" onSubmit={submit}>
          {mode === "signup" && (
            <>
              <fieldset className="auth-role-selector">
                <legend>Choose your role <span>Required</span></legend>
                <div className="auth-role-options">
                  {signupRoles.map((signupRole) => (
                    <label
                      className={`auth-role-choice${selectedRole === signupRole ? " selected" : ""}`}
                      key={signupRole}
                    >
                      <input
                        checked={selectedRole === signupRole}
                        name="signup-role"
                        onChange={() => setSelectedRole(signupRole)}
                        required
                        type="radio"
                        value={signupRole}
                      />
                      <span>{roleLabels[signupRole]}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label>
                Full name
                <input
                  autoComplete="name"
                  onChange={(event) => setFullName(event.target.value)}
                  required
                  value={fullName}
                />
              </label>
            </>
          )}
          <label>
            Email
            <input
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label>
            Password
            <input
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          <button className="auth-submit" type="submit">
            {mode === "login" ? "Login" : "Create account"}
          </button>
        </form>

        {message && <p className="auth-message" role="alert">{message}</p>}
        <p className="auth-setup-note">This portfolio demo stores your session in this browser only.</p>
        <div className="demo-login-list">
          <strong>Try a demo login</strong>
          {demoUsers.map((demoUser) => (
            <button
              key={demoUser.id}
              onClick={() => {
                setEmail(demoUser.email);
                setPassword("demo");
              }}
              type="button"
            >
              {demoUser.email}
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}

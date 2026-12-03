"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured, supabaseSetupMessage } from "@/lib/supabase/config";
import type { UserRole } from "@/lib/supabase/database.types";
import InstallAppButton from "./install-app-button";

const roleNames: Record<UserRole, string> = {
  customer: "SIA Customer",
  company: "SIA Company",
  landlord: "SIA Landlord",
  driver: "SIA Driver",
  admin: "SIA Admin",
};

const rolePaths: Record<UserRole, string> = {
  customer: "/customer",
  company: "/company",
  landlord: "/landlord",
  driver: "/driver",
  admin: "/admin",
};

export default function RoleAuthScreen({ role }: { role: UserRole }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const configured = isSupabaseConfigured();

  useEffect(() => {
    if (!configured) return;
    let active = true;
    const supabase = createClient();

    void (async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (!user || !active) return;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (profile && active) router.replace(rolePaths[profile.role]);
    })().catch((loadError: unknown) => {
      console.error("Could not check the signed-in SIA profile.", loadError);
      if (active) setMessage("We could not check this account. Please try again.");
    });

    return () => {
      active = false;
    };
  }, [configured, router]);

  function chooseMode(nextMode: "login" | "signup") {
    setMode(nextMode);
    setMessage("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!configured) return;
    setBusy(true);

    try {
      const supabase = createClient();
      const normalizedEmail = email.trim().toLowerCase();

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              name: fullName.trim(),
              phone: phone.trim() || null,
              role,
            },
          },
        });
        if (error) throw error;
        if (!data.user) throw new Error("Supabase did not create an account. Please try again.");
        if (data.session) {
          const { error: signOutError } = await supabase.auth.signOut();
          if (signOutError) throw signOutError;
        }
        setPassword("");
        setShowPassword(false);
        setMessage(
          role === "admin"
            ? "Account created. Run the one-time Admin promotion SQL in SETUP.md for this email, then log in."
            : "Account created. If email confirmation is enabled, confirm your email before logging in.",
        );
        setMode("login");
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error || !data.user) {
        setMessage("Invalid email or password");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) {
        await supabase.auth.signOut();
        setMessage("Your account profile is still being set up. Please try again shortly.");
        return;
      }
      if (profile.role !== role) {
        await supabase.auth.signOut();
        setMessage(
          role === "admin" && profile.role === "customer"
            ? "Admin access is not enabled for this email yet. Follow the Admin setup step in SETUP.md."
            : `This account belongs to the SIA ${profile.role} app. Sign in there to continue.`,
        );
        return;
      }

      router.replace(rolePaths[profile.role]);
      router.refresh();
    } catch (authError) {
      console.error("Could not complete Supabase authentication.", authError);
      setMessage(authError instanceof Error ? authError.message : "Unable to continue. Please try again.");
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
            ? "Log in with the email and password for this SIA app."
            : `Create a ${role} account for SIA MARKET.`}
        </p>
        {!configured && <p className="supabase-setup-notice">{supabaseSetupMessage}</p>}
        <form className="auth-form" onSubmit={submit}>
          {mode === "signup" && (
            <>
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
              <label>
                Phone (optional)
                <input
                  autoComplete="tel"
                  maxLength={32}
                  onChange={(event) => setPhone(event.target.value)}
                  value={phone}
                />
              </label>
            </>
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
            {mode === "signup" && <small>Use at least 10 characters.</small>}
          </label>
          <button className="auth-submit" disabled={busy || !configured} type="submit">
            {busy ? "Please wait..." : mode === "signup" ? "Create Account" : "Login"}
          </button>
        </form>
        {message && <p className="auth-message" role="status">{message}</p>}
        <p className="auth-setup-note">Your sign-in is secured by Supabase.</p>
      </section>
    </main>
  );
}

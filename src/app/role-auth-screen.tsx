"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured, supabaseSetupMessage } from "@/lib/supabase/config";
import type { AppRole, UserRole } from "@/lib/supabase/database.types";
import InstallAppButton from "./install-app-button";

const signupRoles: AppRole[] = ["company", "customer", "driver", "landlord"];

const roleDisplayNames: Record<AppRole, string> = {
  company: "Company",
  customer: "Customer",
  driver: "Driver",
  landlord: "Landlord",
};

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

function isUserRole(value: string | null | undefined): value is UserRole {
  return value !== undefined
    && value !== null
    && Object.prototype.hasOwnProperty.call(rolePaths, value);
}

async function getDashboardPath(userId: string): Promise<string> {
  const { data: profile, error } = await createClient()
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return isUserRole(profile?.role) ? rolePaths[profile.role] : rolePaths.customer;
}

function getSupabaseErrorCode(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    return typeof error.code === "string" ? error.code : null;
  }
  return null;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    return typeof error.message === "string" ? error.message : "Unknown Supabase error.";
  }
  return "Unknown Supabase error.";
}

export default function RoleAuthScreen({ role }: { role: UserRole }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [selectedRole, setSelectedRole] = useState<AppRole | null>(null);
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
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session || !active) return;

      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (!user || !active) return;

      const destination = await getDashboardPath(user.id);
      if (active) router.replace(destination);
    })().catch((loadError: unknown) => {
      const code = getSupabaseErrorCode(loadError);
      const detail = getErrorMessage(loadError);
      console.warn("Could not check the signed-in SIA profile.", { code, message: detail });
      if (!active) return;

      if (code === "PGRST205" || code === "42P01") {
        setMessage("The Supabase profiles table is missing. Apply the profile setup SQL, then try again.");
      } else if (code === "42501") {
        setMessage("Supabase denied access to your profile. Apply the profile permissions SQL, then try again.");
      } else {
        setMessage(`Could not check this account: ${detail}`);
      }
    });

    return () => {
      active = false;
    };
  }, [configured, router]);

  function chooseMode(nextMode: "login" | "signup") {
    setMode(nextMode);
    setMessage("");
    if (nextMode === "signup") setSelectedRole(null);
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
        if (!selectedRole) {
          setMessage("Choose an account type before creating your account.");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              name: fullName.trim(),
              phone: phone.trim() || null,
              role: selectedRole,
            },
          },
        });
        if (error) throw error;
        if (!data.user) throw new Error("Supabase did not create an account. Please try again.");
        if (data.session) {
          router.replace(await getDashboardPath(data.user.id));
          router.refresh();
          return;
        }
        setPassword("");
        setShowPassword(false);
        setMessage("Account created. Confirm your email if requested, then log in.");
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

      router.replace(await getDashboardPath(data.user.id));
      router.refresh();
    } catch (authError) {
      console.error("Could not complete Supabase authentication.", authError);
      setMessage(authError instanceof Error ? authError.message : "Unable to continue. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setMessage("");
    if (!configured) return;
    setBusy(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?role=${role}`,
        },
      });
      if (error) throw error;
    } catch (authError) {
      console.error("Could not start Google authentication.", authError);
      setMessage(authError instanceof Error ? authError.message : "Unable to continue with Google. Please try again.");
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
        <p className="auth-eyebrow">
          {mode === "signup"
            ? selectedRole ? `SIA ${roleDisplayNames[selectedRole]}` : "SIA MARKET"
            : roleNames[role]}
        </p>
        <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="auth-description">
          {mode === "login"
            ? "Log in with the email and password for this SIA app."
            : selectedRole
              ? `Create a ${roleDisplayNames[selectedRole].toLowerCase()} account for SIA MARKET.`
              : "Choose your account type, then create your SIA MARKET account."}
        </p>
        {!configured && <p className="supabase-setup-notice">{supabaseSetupMessage}</p>}
        <form className="auth-form" onSubmit={submit}>
          {mode === "signup" && (
            <>
              <fieldset className="auth-role-selector">
                <legend>Account type <span>Required</span></legend>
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
                      <span>{roleDisplayNames[signupRole]}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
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
        <div className="auth-divider"><span>OR</span></div>
        <button
          className="auth-google-button"
          disabled={busy || !configured}
          onClick={signInWithGoogle}
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91c4.45-4.11 7.14-10.17 7.14-17.56Z" />
            <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.84 2.26-8.28 2.26-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
          </svg>
          Continue with Google
        </button>
        {message && <p className="auth-message" role="status">{message}</p>}
        <p className="auth-setup-note">Your sign-in is secured by Supabase.</p>
      </section>
    </main>
  );
}

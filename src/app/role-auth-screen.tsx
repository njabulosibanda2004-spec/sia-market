"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import type { AppRole } from "@/lib/supabase/config";
import { getSupabaseCredentials } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import InstallAppButton from "./install-app-button";

const roleNames: Record<AppRole, string> = {
  customer: "SIA Customer",
  company: "SIA Company",
  landlord: "SIA Landlord",
  driver: "SIA Driver",
};

export default function RoleAuthScreen({ role }: { role: AppRole }) {
  const router = useRouter();
  const [supabase] = useState(() =>
    typeof window !== "undefined" && getSupabaseCredentials()
      ? createSupabaseBrowserClient(role)
      : null,
  );
  const [isRegistering, setIsRegistering] = useState(false);
  const [fullName, setFullName] = useState("");
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [pendingPhone, setPendingPhone] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function finishLogin(userId: string) {
    if (!supabase) return;

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      setMessage(`Could not verify this account: ${error.message}`);
      return;
    }

    if (profile?.role !== role) {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        console.error("Could not clear the mismatched SIA app session.", signOutError);
      }
      setMessage(
        role === "company"
          ? "This account is not provisioned for SIA Company."
          : "This account belongs to a different SIA app.",
      );
      return;
    }

    router.replace(`/${role}`);
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!supabase) {
      setMessage("Supabase is not configured. Set the public Supabase URL and anon key, then restart the app.");
      return;
    }

    setBusy(true);
    try {
      if (isRegistering && role !== "company") {
        if (password.length < 10) {
          setMessage("Choose a password with at least 10 characters.");
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          phone: identity.trim(),
          password,
          options: {
            data: {
              app_role: role,
              full_name: fullName.trim(),
            },
          },
        });

        if (error) {
          setMessage(error.message);
          return;
        }

        if (data.session && data.user) {
          await finishLogin(data.user.id);
        } else if (data.session) {
          setMessage("The account was created, but its profile could not be loaded. Contact support.");
        } else {
          setPendingPhone(identity.trim());
          setMessage("Enter the SMS verification code sent to your phone.");
        }
        return;
      }

      const credentials =
        role === "company"
          ? { email: identity.trim(), password }
          : { phone: identity.trim(), password };
      const { data, error } = await supabase.auth.signInWithPassword(credentials);

      if (error || !data.user) {
        setMessage("Invalid email or password.");
        return;
      }

      await finishLogin(data.user.id);
    } catch (authError) {
      console.error("SIA authentication request failed.", authError);
      setMessage(
        authError instanceof Error
          ? `Authentication failed: ${authError.message}`
          : "Authentication failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifyPhone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!supabase) return;

    setBusy(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone: pendingPhone,
        token: verificationCode.trim(),
        type: "sms",
      });

      if (error || !data.user) {
        setMessage(error?.message ?? "The verification code could not be confirmed.");
        return;
      }

      await finishLogin(data.user.id);
    } catch (authError) {
      console.error("Phone verification request failed.", authError);
      setMessage(
        authError instanceof Error
          ? `Phone verification failed: ${authError.message}`
          : "Phone verification failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  const company = role === "company";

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
        <h1>{pendingPhone ? "Verify your phone" : company ? "Company sign in" : isRegistering ? "Create your account" : "Welcome back"}</h1>
        <p className="auth-description">
          {pendingPhone
            ? `Enter the SMS code sent to ${pendingPhone}.`
            : company
              ? "Sign in with your company administrator email and password."
              : "Sign in with your phone number, or create a secure account."}
        </p>

        {pendingPhone ? (
          <form className="auth-form" onSubmit={verifyPhone}>
            <label>
              SMS verification code
              <input
                autoComplete="one-time-code"
                inputMode="numeric"
                onChange={(event) => setVerificationCode(event.target.value)}
                required
                value={verificationCode}
              />
            </label>
            <button className="auth-submit" disabled={busy} type="submit">
              {busy ? "Verifying..." : "Verify phone"}
            </button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            {isRegistering && !company && (
              <label>
                Name
                <input
                  autoComplete="name"
                  onChange={(event) => setFullName(event.target.value)}
                  required
                  value={fullName}
                />
              </label>
            )}
            <label>
              {company ? "Email address" : "Phone number"}
              <input
                autoComplete={company ? "username" : "tel"}
                inputMode={company ? "email" : "tel"}
                onChange={(event) => setIdentity(event.target.value)}
                placeholder={company ? "name@company.com" : "+263..."}
                required
                type={company ? "email" : "tel"}
                value={identity}
              />
            </label>
            <label>
              Password
              <input
                autoComplete={isRegistering ? "new-password" : "current-password"}
                minLength={isRegistering ? 10 : undefined}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
              {isRegistering && !company && <small>Use at least 10 characters.</small>}
            </label>
            <button className="auth-submit" disabled={busy} type="submit">
              {busy ? "Please wait..." : isRegistering && !company ? "Register" : "Login"}
            </button>
          </form>
        )}

        {message && <p className="auth-message" role="status">{message}</p>}
        {!getSupabaseCredentials() && (
          <p className="auth-setup-note">
            Authentication is locked until Supabase is configured for this deployment.
          </p>
        )}
        {!company && !pendingPhone && (
          <button
            className="auth-mode-toggle"
            onClick={() => {
              setIsRegistering((current) => !current);
              setMessage("");
            }}
            type="button"
          >
            {isRegistering ? "Already registered? Login" : "New here? Register"}
          </button>
        )}
        {company && (
          <p className="auth-setup-note">
            Company access is created by a SIA administrator. Public company registration is disabled.
          </p>
        )}
      </section>
    </main>
  );
}

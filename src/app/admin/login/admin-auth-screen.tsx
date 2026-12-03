"use client";

import { type FormEvent, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { authenticateAdmin, createFirstAdmin, getAdminState } from "@/lib/local-db";
import { getSession, setSession } from "@/lib/local-auth";

export default function AdminAuthScreen() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);
  const [adminExists, setAdminExists] = useState(false);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const session = getSession();
    if (session?.role === "admin") {
      router.replace("/admin");
      return;
    }

    getAdminState()
      .then(({ exists }) => setAdminExists(exists))
      .catch((stateError: unknown) => {
        console.error("Could not check the local Admin account.", stateError);
        setError(stateError instanceof Error ? stateError.message : "Unable to open the local account database.");
      })
      .finally(() => setIsChecking(false));
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      if (!adminExists) {
        const admin = await createFirstAdmin(name, password);
        if (!admin) {
          setAdminExists(true);
          setError("Admin already exists. Sign in with the existing account.");
          return;
        }
        setSession(admin);
        router.replace("/admin");
        return;
      }

      const admin = await authenticateAdmin(name, password);
      if (!admin) {
        setError("Wrong name or password");
        return;
      }
      setSession(admin);
      router.replace("/admin");
    } catch (authError) {
      console.error("Could not complete local Admin authentication.", authError);
      setError(authError instanceof Error ? authError.message : "Unable to continue. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isChecking) {
    return <main className="app-loading">Checking Admin setup...</main>;
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="admin-login-heading">
        <div className="admin-login-brand">
          <span className="admin-login-mark"><ShieldCheck size={22} /></span>
          <strong>SIA MARKET ADMIN</strong>
        </div>
        <h1 id="admin-login-heading">{adminExists ? "Admin sign in" : "Create Admin Account"}</h1>
        <p className="admin-login-intro">
          {adminExists
            ? "Sign in with the name and password for the existing Admin account."
            : "Create the single Admin account for this browser. Save the password securely; it cannot be recovered."}
        </p>
        <form className="admin-login-form" onSubmit={submit}>
          <label>
            Name
            <input
              type="text"
              name="name"
              autoComplete="username"
              required
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label>
            Password
            <span className="password-input-wrap">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete={adminExists ? "current-password" : "new-password"}
                required
                minLength={adminExists ? undefined : 10}
                maxLength={256}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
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
            {!adminExists && (
              <small>At least 10 characters, including a letter, a number, and a symbol.</small>
            )}
          </label>
          {adminExists && <p className="admin-login-footer">Admin already exists.</p>}
          {error && <p className="admin-login-error" role="alert">{error}</p>}
          <button className="admin-login-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Please wait..."
              : adminExists
                ? "Login"
                : "Create Admin Account"}
          </button>
        </form>
        <p className="admin-login-footer">Account data stays in this browser on this device.</p>
      </section>
    </main>
  );
}

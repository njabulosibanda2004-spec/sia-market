"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { appRoles, clearSession, setSession, useSessionSnapshot, type AppRole, type UserRole } from "@/lib/local-auth";
import {
  createAccount,
  deleteAccount,
  listAccounts,
  renameAccount,
  resetAccountPassword,
  type PublicUser,
} from "@/lib/local-db";
import AdminLogoutButton from "./logout-button";

const roleLabels: Record<UserRole, string> = {
  admin: "Admin",
  customer: "Customer",
  company: "Company",
  landlord: "Landlord",
  driver: "Driver",
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const sessionSnapshot = useSessionSnapshot();
  const admin = sessionSnapshot.session?.role === "admin" ? sessionSnapshot.session : null;
  const [accounts, setAccounts] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [newRole, setNewRole] = useState<AppRole>("customer");
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const refreshAccounts = useCallback(async () => {
    const users = await listAccounts();
    setAccounts(users);
  }, []);

  useEffect(() => {
    if (!sessionSnapshot.ready) return;
    const session = sessionSnapshot.session;
    if (!session || session.role !== "admin") {
      if (session) clearSession();
      router.replace("/login");
      return;
    }
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      return refreshAccounts()
        .catch((loadError: unknown) => {
          console.error("Could not load local account records.", loadError);
          setError(loadError instanceof Error ? loadError.message : "Unable to load accounts.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });
    return () => {
      active = false;
    };
  }, [refreshAccounts, router, sessionSnapshot]);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await createAccount(newRole, newName, newPassword);
      setNewName("");
      setNewPassword("");
      setNotice(`${roleLabels[newRole]} account created.`);
      await refreshAccounts();
    } catch (createError) {
      console.error("Could not create the local account.", createError);
      setError(createError instanceof Error ? createError.message : "Unable to create account.");
    } finally {
      setBusy(false);
    }
  }

  async function renameUser(user: PublicUser, form: HTMLFormElement) {
    const formData = new FormData(form);
    const name = String(formData.get("name") ?? "");
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await renameAccount(user.role, user.id, name);
      if (user.role === "admin" && admin?.id === user.id) {
        const updatedAdmin = { ...admin, name: name.trim() };
        setSession(updatedAdmin);
      }
      setNotice(`${roleLabels[user.role]} name updated.`);
      await refreshAccounts();
    } catch (renameError) {
      console.error("Could not update the local account name.", renameError);
      setError(renameError instanceof Error ? renameError.message : "Unable to update account.");
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(user: PublicUser, form: HTMLFormElement) {
    const formData = new FormData(form);
    const password = String(formData.get("password") ?? "");
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await resetAccountPassword(user.role, user.id, password);
      form.reset();
      setNotice(`${roleLabels[user.role]} password reset.`);
    } catch (resetError) {
      console.error("Could not reset the local account password.", resetError);
      setError(resetError instanceof Error ? resetError.message : "Unable to reset password.");
    } finally {
      setBusy(false);
    }
  }

  async function removeUser(user: PublicUser) {
    if (user.role === "admin") return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await deleteAccount(user.role, user.id);
      setNotice(`${roleLabels[user.role]} account deleted.`);
      await refreshAccounts();
    } catch (deleteError) {
      console.error("Could not delete the local account.", deleteError);
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete account.");
    } finally {
      setBusy(false);
    }
  }

  if (!sessionSnapshot.ready || !admin) {
    return <main className="app-loading">Checking Admin access...</main>;
  }

  return (
    <main className="admin-dashboard-page">
      <header className="admin-dashboard-header">
        <div>
          <p>Welcome, {admin?.name ?? "Admin"}</p>
          <h1>SIA MARKET Dashboard</h1>
        </div>
        <AdminLogoutButton />
      </header>
      <div className="admin-dashboard-content">
        <section className="admin-dashboard-section">
          <h2>Create Account</h2>
          <p>Only Admin can create Customer, Company, Landlord, and Driver accounts.</p>
          <form className="admin-account-create-form" onSubmit={createUser}>
            <label>
              Role
              <select value={newRole} onChange={(event) => setNewRole(event.target.value as AppRole)}>
                {appRoles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
              </select>
            </label>
            <label>
              Name
              <input
                autoComplete="off"
                maxLength={80}
                onChange={(event) => setNewName(event.target.value)}
                required
                value={newName}
              />
            </label>
            <label>
              Password
              <input
                autoComplete="new-password"
                minLength={10}
                maxLength={256}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                type="password"
                value={newPassword}
              />
              <small>Use at least 10 characters.</small>
            </label>
            <button className="admin-login-submit" disabled={busy} type="submit">
              {busy ? "Saving..." : "Create Account"}
            </button>
          </form>
        </section>

        <section className="admin-dashboard-section">
          <div className="admin-users-heading">
            <div>
              <h2>All Accounts</h2>
              <p>{accounts.length} accounts in this browser</p>
            </div>
            <button className="admin-logout-button" disabled={busy || loading} onClick={() => {
              setBusy(true);
              refreshAccounts()
                .catch((refreshError: unknown) => setError(refreshError instanceof Error ? refreshError.message : "Unable to refresh accounts."))
                .finally(() => setBusy(false));
            }} type="button">
              Refresh
            </button>
          </div>
          {error && <p className="admin-login-error" role="alert">{error}</p>}
          {notice && <p className="admin-success-message" role="status">{notice}</p>}
          {loading ? (
            <p className="admin-users-empty">Loading accounts...</p>
          ) : accounts.length === 0 ? (
            <p className="admin-users-empty">No accounts exist yet.</p>
          ) : (
            <div className="admin-account-list">
              {accounts.map((user) => (
                <article className="admin-account-card" key={`${user.role}-${user.id}`}>
                  <div className="admin-account-summary">
                    <span className={`admin-role-badge role-${user.role}`}>{roleLabels[user.role]}</span>
                    <small>Created {new Date(user.createdAt).toLocaleDateString()}</small>
                  </div>
                  <form
                    className="admin-account-inline-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void renameUser(user, event.currentTarget);
                    }}
                  >
                    <label>
                      Name
                      <input defaultValue={user.name} maxLength={80} name="name" required />
                    </label>
                    <button className="admin-logout-button" disabled={busy} type="submit">Save name</button>
                  </form>
                  <form
                    className="admin-account-inline-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void resetPassword(user, event.currentTarget);
                    }}
                  >
                    <label>
                      Reset password
                      <input
                        autoComplete="new-password"
                        maxLength={256}
                        minLength={10}
                        name="password"
                        required
                        type="password"
                      />
                    </label>
                    <button className="admin-logout-button" disabled={busy} type="submit">Reset</button>
                  </form>
                  <button
                    className="admin-delete-button"
                    disabled={busy || user.role === "admin"}
                    onClick={() => void removeUser(user)}
                    type="button"
                  >
                    {user.role === "admin" ? "Only Admin cannot be deleted" : "Delete account"}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
        <section className="admin-dashboard-section">
          <h2>Local account storage</h2>
          <p>
            Passwords are stored as salted PBKDF2 hashes in IndexedDB. This database and its session are
            local to this browser profile; browser storage can be inspected, modified, or cleared and is
            not a server-enforced security boundary.
          </p>
        </section>
      </div>
    </main>
  );
}

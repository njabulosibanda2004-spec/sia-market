"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, House, LogOut, Package, Truck } from "lucide-react";
import type { AppProfile } from "@/lib/supabase/auth";
import type { AppRole } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import InstallAppButton from "./install-app-button";

type DataRow = Record<string, unknown> & { id?: string };
type SectionConfig = {
  title: string;
  table: string;
  filter?: { column: string; value: string };
};

const appNames: Record<AppRole, string> = {
  customer: "SIA Customer",
  company: "SIA Company",
  landlord: "SIA Landlord",
  driver: "SIA Driver",
};

const roleLabels: Record<AppRole, string> = {
  customer: "Customer",
  company: "Company",
  landlord: "Landlord",
  driver: "Driver",
};

const roleInitials: Record<AppRole, string> = {
  customer: "C",
  company: "S",
  landlord: "H",
  driver: "D",
};

const sectionTitles: Record<AppRole, SectionConfig[]> = {
  customer: [
    { title: "Marketplace products", table: "products" },
    { title: "Your orders", table: "orders" },
    { title: "Your payments", table: "payments" },
  ],
  company: [
    { title: "All customer orders", table: "orders" },
    { title: "Your products", table: "products" },
    { title: "Drivers", table: "profiles", filter: { column: "role", value: "driver" } },
    { title: "Landlords", table: "profiles", filter: { column: "role", value: "landlord" } },
  ],
  landlord: [
    { title: "Your properties", table: "properties" },
    { title: "Your tenants", table: "tenants" },
    { title: "Your rent payments", table: "payments" },
  ],
  driver: [
    { title: "Your deliveries", table: "deliveries" },
    { title: "Your trips and earnings", table: "trips" },
  ],
};

function getRowTitle(row: DataRow) {
  for (const key of ["name", "full_name", "title", "tenant_name", "description", "items"]) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value;
    if (Array.isArray(value) && value.length) return value.map(String).join(", ");
    if (value && typeof value === "object") return JSON.stringify(value);
  }
  return typeof row.id === "string" ? `Record ${row.id.slice(0, 8)}` : "Record";
}

function getRowDetail(row: DataRow) {
  const details: string[] = [];
  for (const key of ["category", "address", "delivery_address", "status", "payment_status", "phone", "role", "stock"]) {
    const value = row[key];
    if (typeof value === "string" && value) details.push(value.replaceAll("_", " "));
    if (key === "stock" && typeof value === "number") details.push(`stock ${value}`);
  }
  return details.join(" · ");
}

function getRowAmount(row: DataRow) {
  for (const key of ["amount", "monthly_rent", "earnings", "price"]) {
    const value = row[key];
    if (typeof value === "number" || (typeof value === "string" && value.trim())) {
      const amount = Number(value);
      if (Number.isFinite(amount)) return `$${amount.toFixed(2)}`;
    }
  }
  return null;
}

function SectionIcon({ title }: { title: string }) {
  if (title.toLowerCase().includes("driver") || title.toLowerCase().includes("deliver")) {
    return <Truck size={18} aria-hidden="true" />;
  }
  if (title.toLowerCase().includes("propert")) return <House size={18} aria-hidden="true" />;
  if (title.toLowerCase().includes("product")) return <Package size={18} aria-hidden="true" />;
  return <Building2 size={18} aria-hidden="true" />;
}

export default function RoleDashboard({
  role,
  profile,
}: {
  role: AppRole;
  profile: AppProfile;
}) {
  const router = useRouter();
  const [supabase] = useState(() =>
    typeof window !== "undefined" ? createSupabaseBrowserClient(role) : null,
  );
  const [sections, setSections] = useState<Record<string, DataRow[]>>({});
  const [loadedUserId, setLoadedUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [logoutBusy, setLogoutBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let active = true;
    const { data: authListener } = client.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setSections({});
        setLoadedUserId("");
        setLoading(true);
        router.replace(`/${role}/login`);
        router.refresh();
      }
    });

    async function loadRecords() {
      setLoading(true);
      setError("");
      try {
        const results = await Promise.all(sectionTitles[role].map(async (section) => {
          let query = client.from(section.table).select("*");
          if (section.filter) {
            query = query.eq(section.filter.column, section.filter.value);
          }
          if (
            (role === "customer" && ["orders", "payments"].includes(section.table)) ||
            (role === "landlord" && ["properties", "tenants"].includes(section.table)) ||
            (role === "driver" && ["deliveries", "trips"].includes(section.table))
          ) {
            query = query.eq("user_id", profile.id);
          }
          if (role === "company" && section.table === "products") {
            query = query.eq("user_id", profile.id);
          }
          if (role === "landlord" && section.title === "Your rent payments") {
            query = query.eq("landlord_id", profile.id).eq("category", "rent");
          }

          const { data, error: queryError } = await query
            .order("created_at", { ascending: false })
            .limit(100);

          if (queryError) throw queryError;
          return [section.title, (data ?? []) as DataRow[]] as const;
        }));

        if (active) {
          setSections(Object.fromEntries(results));
          setLoadedUserId(profile.id);
        }
      } catch (loadError) {
        console.error("Could not load role dashboard records.", loadError);
        if (active) {
          setSections({});
          setLoadedUserId(profile.id);
          setError(
            loadError instanceof Error
              ? `Unable to load account data: ${loadError.message}`
              : "Unable to load account data. Check your Supabase configuration.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadRecords();
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [profile.id, role, router, supabase]);

  async function logout() {
    if (!supabase) return;
    setLogoutBusy(true);
    setError("");
    setSections({});
    setLoadedUserId("");
    setLoading(true);
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        setError(`Logout failed: ${signOutError.message}`);
        setLogoutBusy(false);
        return;
      }
      router.replace(`/${role}/login`);
      router.refresh();
    } catch (logoutError) {
      console.error("SIA account logout failed.", logoutError);
      setError(
        logoutError instanceof Error
          ? `Logout failed: ${logoutError.message}`
          : "Logout failed. Please try again.",
      );
      setLogoutBusy(false);
    }
  }

  const welcomeName = profile.full_name || profile.phone || (role === "company" ? "Company admin" : "there");

  return (
    <main className={`app-shell role-shell role-${role}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">{roleInitials[role]}</div>
          <strong>{appNames[role].toUpperCase()}</strong>
        </div>
        <nav>
          <Link className="role-home-link" href="/download">
            <Building2 size={18} aria-hidden="true" />
            <span>All apps</span>
          </Link>
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{welcomeName.slice(0, 2).toUpperCase()}</div>
          <div><b>{welcomeName}</b><small>{roleLabels[role]} account</small></div>
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <p>Welcome, {welcomeName}</p>
            <h1>{appNames[role]}</h1>
          </div>
          <div className="role-top-actions">
            <InstallAppButton appName={appNames[role]} />
            <button className="logout-button" disabled={logoutBusy} onClick={logout} type="button">
              <LogOut size={16} aria-hidden="true" />
              {logoutBusy ? "Logging out..." : "Logout"}
            </button>
          </div>
        </header>

        <div className="role-view">
          {error && <p className="role-error" role="alert">{error}</p>}
          <div className="data-section-grid">
            {sectionTitles[role].map((section) => {
              const rows = loadedUserId === profile.id ? sections[section.title] ?? [] : [];
              const loadingCurrentUser = loading || loadedUserId !== profile.id;
              return (
                <section className="data-panel" key={section.title}>
                  <header className="data-panel-heading">
                    <span><SectionIcon title={section.title} /></span>
                    <div><h2>{section.title}</h2><small>{rows.length} records</small></div>
                  </header>
                  {loadingCurrentUser ? (
                    <p className="empty-state">Loading your secure data...</p>
                  ) : rows.length === 0 ? (
                    <p className="empty-state">No records to show yet.</p>
                  ) : (
                    <ul className="data-record-list">
                      {rows.map((row, index) => (
                        <li key={row.id ?? `${section.title}-${index}`}>
                          <div>
                            <strong>{getRowTitle(row)}</strong>
                            {getRowDetail(row) && <small>{getRowDetail(row)}</small>}
                          </div>
                          {getRowAmount(row) && <b>{getRowAmount(row)}</b>}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
          <p className="data-privacy-note">
            Your account data is protected by Supabase authentication and database row-level security.
          </p>
        </div>
      </section>
    </main>
  );
}


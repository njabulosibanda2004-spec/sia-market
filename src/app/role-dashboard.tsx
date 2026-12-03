"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, House, LogOut, Package, Truck } from "lucide-react";
import { getDashboardSections, type DashboardSection, type LocalRecord } from "@/lib/local-db";
import { clearSession, type AppRole, type SessionUser } from "@/lib/local-auth";
import InstallAppButton from "./install-app-button";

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

function getRowTitle(row: LocalRecord): string {
  for (const key of ["name", "full_name", "title", "tenant_name", "description", "items"]) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value;
    if (Array.isArray(value) && value.length) return value.map(String).join(", ");
    if (value && typeof value === "object") return JSON.stringify(value);
  }
  return typeof row.id === "string" ? `Record ${row.id.slice(0, 8)}` : "Record";
}

function getRowDetail(row: LocalRecord): string {
  const details: string[] = [];
  for (const key of ["category", "address", "delivery_address", "status", "payment_status", "role", "stock"]) {
    const value = row[key];
    if (typeof value === "string" && value) details.push(value.replaceAll("_", " "));
    if (key === "stock" && typeof value === "number") details.push(`stock ${value}`);
  }
  return details.join(" · ");
}

function getRowAmount(row: LocalRecord): string | null {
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
  profile: SessionUser;
}) {
  const router = useRouter();
  const dataKey = `${role}:${profile.id}`;
  const [dashboardData, setDashboardData] = useState<{
    key: string;
    sections: DashboardSection[];
    error: string;
  }>({ key: "", sections: [], error: "" });
  const [logoutBusy, setLogoutBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getDashboardSections(role, profile.id)
      .then((result) => {
        if (active) setDashboardData({ key: dataKey, sections: result, error: "" });
      })
      .catch((loadError: unknown) => {
        console.error("Could not load local role dashboard records.", loadError);
        if (active) {
          setDashboardData({
            key: dataKey,
            sections: [],
            error: loadError instanceof Error ? loadError.message : "Unable to load account data.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [dataKey, profile.id, role]);

  function logout() {
    setLogoutBusy(true);
    try {
      clearSession();
      router.replace(`/${role}/login`);
    } catch (logoutError) {
      console.error("Could not clear the local SIA session.", logoutError);
      setDashboardData((current) => ({
        ...current,
        error: logoutError instanceof Error ? logoutError.message : "Unable to log out.",
      }));
      setLogoutBusy(false);
    }
  }

  const welcomeName = profile.name;
  const loading = dashboardData.key !== dataKey;
  const sections = loading ? [] : dashboardData.sections;
  const error = loading ? "" : dashboardData.error;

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
            {sections.map((section) => (
              <section className="data-panel" key={section.title}>
                <header className="data-panel-heading">
                  <span><SectionIcon title={section.title} /></span>
                  <div><h2>{section.title}</h2><small>{section.rows.length} records</small></div>
                </header>
                {loading ? (
                  <p className="empty-state">Loading your account data...</p>
                ) : section.rows.length === 0 ? (
                  <p className="empty-state">No records to show yet.</p>
                ) : (
                  <ul className="data-record-list">
                    {section.rows.map((row, index) => (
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
            ))}
          </div>
          <p className="data-privacy-note">
            Account information is stored in this browser on this device. It does not sync to other devices.
          </p>
        </div>
      </section>
    </main>
  );
}

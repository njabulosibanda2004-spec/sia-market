import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/admin-auth";
import AdminLogoutButton from "./logout-button";

const stats = [
  { label: "Customers", value: "10,482", change: "+126" },
  { label: "Active orders", value: "284" },
  { label: "Money locked", value: "$18,450" },
  { label: "Monday payout", value: "$12,280" },
];

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<main className="admin-dashboard-page">Loading admin dashboard...</main>}>
      <AdminDashboardContent />
    </Suspense>
  );
}

async function AdminDashboardContent() {
  const admin = await getCurrentAdmin();
  if (!admin || admin.role !== "admin") {
    redirect("/login");
  }

  return (
    <main className="admin-dashboard-page">
      <header className="admin-dashboard-header">
        <div>
          <p>Secure administration</p>
          <h1>SIA MARKET Dashboard</h1>
        </div>
        <AdminLogoutButton />
      </header>
      <div className="admin-dashboard-content">
        <section className="stats-grid" aria-label="Platform overview">
          {stats.map((stat) => (
            <article className="stat-card" key={stat.label}>
              <p>{stat.label}</p>
              <div><strong>{stat.value}</strong>{stat.change && <span>{stat.change}</span>}</div>
            </article>
          ))}
        </section>
        <section className="admin-dashboard-section">
          <h2>Admin access verified</h2>
          <p>
            You are signed in with the administrator role. Admin pages are protected by a
            server-verified session and are unavailable to customer, driver, and company accounts.
          </p>
        </section>
      </div>
    </main>
  );
}

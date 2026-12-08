import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Download } from "lucide-react";

const apps = [
  {
    name: "SIA Customer",
    description: "Browse homes and manage your marketplace orders.",
    href: "/customer",
    icon: "/icons/customer-192.png",
    tone: "customer",
  },
  {
    name: "SIA Company",
    description: "Review the orders assigned to your company.",
    href: "/company",
    icon: "/icons/company-192.png",
    tone: "company",
  },
  {
    name: "SIA Landlord",
    description: "Publish properties and review your listing orders.",
    href: "/landlord",
    icon: "/icons/landlord-192.png",
    tone: "landlord",
  },
  {
    name: "SIA Driver",
    description: "Find available jobs and manage your deliveries.",
    href: "/driver",
    icon: "/icons/driver-192.png",
    tone: "driver",
  },
];

export default function DownloadHubPage() {
  return (
    <main className="app-hub-page">
      <header className="app-hub-header">
        <div className="brand-mark" aria-hidden="true">S</div>
        <div>
          <p>SIA MARKET</p>
          <h1>Choose your dashboard</h1>
        </div>
        <Link className="app-hub-admin-link" href="/">
          Browse marketplace
        </Link>
      </header>
      <section className="app-hub-intro">
        <p>Explore the SIA Market demo by role.</p>
        <span>Every dashboard is available without a backend or account restriction.</span>
      </section>
      <section className="app-hub-grid" aria-label="Download SIA MARKET apps">
        {apps.map((app) => (
          <article className={`app-hub-card ${app.tone}`} key={app.href}>
            <div className="app-hub-card-top">
              <Image alt="" className="download-app-icon" height={52} src={app.icon} width={52} />
              <span className="app-hub-label">DEMO DASHBOARD</span>
            </div>
            <h2>{app.name}</h2>
            <p>{app.description}</p>
            <div className="download-instructions">
              <p>Open the dashboard to explore role-specific mock listings and order data.</p>
            </div>
            <Link className="app-hub-link" href={app.href}>
              <Download size={17} aria-hidden="true" />
              <span>Open {app.name}</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </section>
      <p className="app-hub-footer">
        Sample data is stored locally in your browser and can be reset by clearing site storage.
      </p>
    </main>
  );
}

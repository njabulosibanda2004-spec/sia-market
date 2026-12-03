import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Download } from "lucide-react";

const apps = [
  {
    name: "SIA Customer",
    description: "Shop local products, follow your orders, and check payments.",
    href: "/customer",
    icon: "/icons/customer-192.png",
    tone: "customer",
  },
  {
    name: "SIA Company",
    description: "View company orders, products, drivers, and landlords.",
    href: "/company",
    icon: "/icons/company-192.png",
    tone: "company",
  },
  {
    name: "SIA Landlord",
    description: "Manage your properties, tenants, and rent payments.",
    href: "/landlord",
    icon: "/icons/landlord-192.png",
    tone: "landlord",
  },
  {
    name: "SIA Driver",
    description: "See your deliveries, trips, and earnings.",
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
          <h1>Download your app</h1>
        </div>
        <Link className="app-hub-admin-link" href="/admin/login">
          Admin Login / Admin Sign Up
        </Link>
      </header>
      <section className="app-hub-intro">
        <p>Four separate SIA apps. Install only the one you need.</p>
        <span>Each app keeps its own icon and personal account area.</span>
      </section>
      <section className="app-hub-grid" aria-label="Download SIA MARKET apps">
        {apps.map((app) => (
          <article className={`app-hub-card ${app.tone}`} key={app.href}>
            <div className="app-hub-card-top">
              <Image alt="" className="download-app-icon" height={52} src={app.icon} width={52} />
              <span className="app-hub-label">SEPARATE INSTALLABLE APP</span>
            </div>
            <h2>Download {app.name}</h2>
            <p>{app.description}</p>
            <div className="download-instructions">
              <p><strong>Phone:</strong> Open the app; on iPhone use Safari Share → Add to Home Screen. On Android Chrome choose Install app.</p>
              <p><strong>Laptop:</strong> Open the app in Chrome or Edge and click the install icon in the address bar.</p>
            </div>
            <Link className="app-hub-link" href={app.href}>
              <Download size={17} aria-hidden="true" />
              <span>Install / Open {app.name}</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </section>
      <p className="app-hub-footer">
        The Install / Open button takes you to that app&apos;s own install page. Installation requires an HTTPS deployment.
      </p>
    </main>
  );
}

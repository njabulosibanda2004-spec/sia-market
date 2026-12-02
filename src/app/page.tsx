import Link from "next/link";
import { ArrowUpRight, Building2, Download, House, ShoppingBag, Truck } from "lucide-react";

const apps = [
  {
    name: "Customer App",
    description: "Shop local products, browse deals, find a home, and arrange delivery.",
    href: "/customer",
    label: "SIA CUSTOMER",
    icon: ShoppingBag,
    tone: "customer",
  },
  {
    name: "Company App",
    description: "Add products, manage customer orders, and follow your sales.",
    href: "/company",
    label: "SIA COMPANY",
    icon: Building2,
    tone: "company",
  },
  {
    name: "Landlord App",
    description: "List houses, review tenant bookings, and track rent.",
    href: "/landlord",
    label: "SIA LANDLORD",
    icon: House,
    tone: "landlord",
  },
  {
    name: "Driver App",
    description: "Set your availability, accept delivery trips, and track earnings.",
    href: "/driver",
    label: "SIA DRIVER",
    icon: Truck,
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
          <h1>Choose your app</h1>
        </div>
      </header>
      <section className="app-hub-intro">
        <p>One marketplace, four apps built for the way you work.</p>
        <span>Open an app to install it on your phone or computer.</span>
      </section>
      <section className="app-hub-grid" aria-label="SIA MARKET apps">
        {apps.map((app) => {
          const Icon = app.icon;
          return (
            <article className={`app-hub-card ${app.tone}`} key={app.href}>
              <div className="app-hub-card-top">
                <span className="app-hub-icon"><Icon size={23} /></span>
                <span className="app-hub-label">{app.label}</span>
              </div>
              <h2>{app.name}</h2>
              <p>{app.description}</p>
              <Link className="app-hub-link" href={app.href}>
                <Download size={17} />
                <span>Download / Open</span>
                <ArrowUpRight size={16} />
              </Link>
            </article>
          );
        })}
      </section>
      <p className="app-hub-footer">
        Install using your browser. On iPhone or iPad, use Safari&apos;s Share menu and choose
        Add to Home Screen.
      </p>
    </main>
  );
}

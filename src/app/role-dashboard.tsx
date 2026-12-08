"use client";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { ArrowLeft, Building2, House, MapPin, Package, Truck } from "lucide-react";
import { createOrder, type DemoListing, type DemoOrder, type DemoRole } from "@/lib/demo-store";
import { useDemoData } from "@/lib/use-demo-data";
import { formatPrice, ListingMarketplace } from "./listing-marketplace";
import LogoutButton from "./logout-button";

const roleTitles: Record<DemoRole, string> = {
  customer: "Customer Marketplace",
  landlord: "Landlord Dashboard",
  driver: "Driver Dashboard",
  company: "Company Dashboard",
};

const roleIcons: Record<DemoRole, typeof House> = {
  customer: Package,
  landlord: House,
  driver: Truck,
  company: Building2,
};

function OrderCard({
  order,
  action,
  actionLabel,
}: {
  order: DemoOrder;
  action?: () => void;
  actionLabel?: string;
}) {
  return (
    <article className="portfolio-order-card">
      <div className="portfolio-order-icon"><House size={18} aria-hidden="true" /></div>
      <div className="portfolio-order-main">
        <strong>{order.listing_title}</strong>
        <small>Order {order.id.slice(-8)} · {new Date(order.created_at).toLocaleDateString()}</small>
      </div>
      <span className={`portfolio-status status-${order.status}`}>{order.status}</span>
      <strong className="portfolio-order-total">{formatPrice(order.total)}</strong>
      {action && actionLabel && (
        <button className="portfolio-button portfolio-button-secondary" onClick={action} type="button">
          {actionLabel}
        </button>
      )}
    </article>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="portfolio-empty-state">{children}</p>;
}

export default function RoleDashboard({ role }: { role: DemoRole }) {
  const { user, listings, orders, ready, error, setError, updateListings, updateOrders } = useDemoData(role);
  const [notice, setNotice] = useState("");
  const [showAddListing, setShowAddListing] = useState(false);
  const [listingTitle, setListingTitle] = useState("");
  const [listingCategory, setListingCategory] = useState<DemoListing["category"]>("house");
  const [listingPrice, setListingPrice] = useState("");
  const [listingLocation, setListingLocation] = useState("");
  const [listingDescription, setListingDescription] = useState("");
  const [listingImage, setListingImage] = useState("");
  const Icon = roleIcons[role];

  if (!ready || !user) {
    return <main className="app-loading">Loading your SIA Market demo...</main>;
  }

  const activeUser = user;
  const myListings = listings.filter((listing) => listing.owner_id === activeUser.id);
  const myOrders = orders.filter((order) => {
    if (role === "customer") return order.customer_id === activeUser.id;
    if (role === "landlord") return order.landlord_id === activeUser.id;
    if (role === "driver") return order.driver_id === activeUser.id;
    return order.company_id === activeUser.id;
  });
  const availableJobs = role === "driver"
    ? orders.filter((order) => order.status === "pending" && order.driver_id === null)
    : [];
  const revenue = myOrders.reduce((sum, order) => sum + order.total, 0);

  function placeOrder(listing: DemoListing) {
    const newOrder = createOrder(listing, activeUser);
    if (updateOrders([newOrder, ...orders])) {
      setNotice(`Order placed for “${listing.title}”.`);
      setError("");
    }
  }

  function updateOrder(orderId: string, updates: Partial<DemoOrder>, successMessage: string) {
    const nextOrders = orders.map((order) => (
      order.id === orderId ? { ...order, ...updates } : order
    ));
    if (updateOrders(nextOrders)) {
      setNotice(successMessage);
      setError("");
    }
  }

  function addListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newListing: DemoListing = {
      id: `listing-${window.crypto.randomUUID()}`,
      title: listingTitle.trim(),
      category: listingCategory,
      price: Number(listingPrice),
      location: listingLocation.trim(),
      description: listingDescription.trim(),
      image: listingImage.trim() || "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85",
      owner_id: activeUser.id,
      landlord_name: activeUser.name,
    };
    if (!updateListings([newListing, ...listings])) return;
    setShowAddListing(false);
    setListingTitle("");
    setListingPrice("");
    setListingLocation("");
    setListingDescription("");
    setListingImage("");
    setNotice("Your listing has been added.");
    setError("");
  }

  return (
    <main className={`portfolio-dashboard role-${role}`}>
      <header className="portfolio-dashboard-header">
        <Link aria-label="SIA Market home" className="portfolio-brand" href="/">
          <span className="portfolio-brand-mark">S</span>
          <span>SIA <b>MARKET</b></span>
        </Link>
        <nav className="portfolio-dashboard-nav" aria-label="Dashboard navigation">
          <Link href="/customer"><Package size={16} aria-hidden="true" />Customer</Link>
          <Link href="/landlord"><House size={16} aria-hidden="true" />Landlord</Link>
          <Link href="/driver"><Truck size={16} aria-hidden="true" />Driver</Link>
          <Link href="/company"><Building2 size={16} aria-hidden="true" />Company</Link>
        </nav>
        <div className="portfolio-account-actions">
          <span className="portfolio-account-name">{user.name}</span>
          <LogoutButton />
        </div>
      </header>

      <section className="portfolio-dashboard-content">
        <Link className="portfolio-back-link" href="/"><ArrowLeft size={15} aria-hidden="true" />Browse marketplace</Link>
        <div className="portfolio-dashboard-title">
          <div className="portfolio-dashboard-icon"><Icon size={22} aria-hidden="true" /></div>
          <div><p>SIA MARKET · {role.toUpperCase()}</p><h1>{roleTitles[role]}</h1></div>
          {role === "landlord" && (
            <button className="portfolio-button" onClick={() => setShowAddListing(true)} type="button">Add Listing</button>
          )}
        </div>
        {error && <p className="portfolio-feedback portfolio-feedback-error" role="alert">{error}</p>}
        {notice && <p className="portfolio-feedback" role="status">{notice}</p>}

        {role === "customer" && (
          <>
            <section className="portfolio-dashboard-section">
              <div className="portfolio-section-heading"><div><p>EXPLORE HARARE & BULAWAYO</p><h2>Marketplace</h2></div></div>
              <ListingMarketplace listings={listings} onPlaceOrder={placeOrder} user={user} />
            </section>
            <section className="portfolio-dashboard-section">
              <div className="portfolio-section-heading"><div><p>YOUR ACCOUNT</p><h2>My Orders</h2></div><span>{myOrders.length} orders</span></div>
              {myOrders.length ? myOrders.map((order) => <OrderCard key={order.id} order={order} />) : <EmptyState>No orders yet.</EmptyState>}
            </section>
          </>
        )}

        {role === "landlord" && (
          <>
            <section className="portfolio-dashboard-section">
              <div className="portfolio-section-heading"><div><p>YOUR PROPERTIES</p><h2>My Listings</h2></div><span>{myListings.length} listings</span></div>
              {myListings.length ? (
                <div className="portfolio-listing-grid portfolio-owned-listings">
                  {myListings.map((listing) => (
                    <article className="portfolio-listing-card" key={listing.id}>
                      <div className="portfolio-listing-image"><Image alt={listing.title} height={420} loading="lazy" src={listing.image} unoptimized width={640} /><span>{listing.category}</span></div>
                      <div className="portfolio-listing-content">
                        <p className="portfolio-listing-location"><MapPin size={14} aria-hidden="true" />{listing.location}</p>
                        <h3>{listing.title}</h3>
                        <div className="portfolio-listing-footer"><strong>{formatPrice(listing.price)}<small>{listing.category === "stand" ? " · once-off" : " · monthly"}</small></strong></div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : <EmptyState>No listings yet. Use Add Listing to publish your first property.</EmptyState>}
            </section>
            <section className="portfolio-dashboard-section">
              <div className="portfolio-section-heading"><div><p>PROPERTY ACTIVITY</p><h2>My Orders</h2></div><span>{myOrders.length} orders</span></div>
              {myOrders.length ? myOrders.map((order) => (
                <OrderCard
                  action={order.status === "pending"
                    ? () => updateOrder(order.id, { status: "confirmed" }, "Order confirmed.")
                    : undefined}
                  actionLabel={order.status === "pending" ? "Confirm" : undefined}
                  key={order.id}
                  order={order}
                />
              )) : <EmptyState>No orders yet.</EmptyState>}
            </section>
          </>
        )}

        {role === "driver" && (
          <>
            <section className="portfolio-dashboard-section">
              <div className="portfolio-section-heading"><div><p>ASSIGNED TO YOU</p><h2>My Deliveries</h2></div><span>{myOrders.length} deliveries</span></div>
              {myOrders.length ? myOrders.map((order) => (
                <OrderCard
                  action={order.status !== "delivered"
                    ? () => updateOrder(order.id, { status: "delivered" }, "Delivery marked as delivered.")
                    : undefined}
                  actionLabel={order.status !== "delivered" ? "Mark delivered" : undefined}
                  key={order.id}
                  order={order}
                />
              )) : <EmptyState>No deliveries yet.</EmptyState>}
            </section>
            <section className="portfolio-dashboard-section">
              <div className="portfolio-section-heading"><div><p>OPEN REQUESTS</p><h2>Available Jobs</h2></div><span>{availableJobs.length} jobs</span></div>
              {availableJobs.length ? availableJobs.map((order) => (
                <OrderCard
                  action={() => updateOrder(order.id, { driver_id: user.id, status: "confirmed" }, "Job accepted. It is now in My Deliveries.")}
                  actionLabel="Accept job"
                  key={order.id}
                  order={order}
                />
              )) : <EmptyState>No available jobs right now.</EmptyState>}
            </section>
          </>
        )}

        {role === "company" && (
          <>
            <section className="portfolio-stats-grid" aria-label="Company order statistics">
              <article><span>Total orders</span><strong>{myOrders.length}</strong></article>
              <article><span>Revenue</span><strong>{formatPrice(revenue)}</strong></article>
              <article><span>Pending orders</span><strong>{myOrders.filter((order) => order.status === "pending").length}</strong></article>
            </section>
            <section className="portfolio-dashboard-section">
              <div className="portfolio-section-heading"><div><p>COMPANY ACTIVITY</p><h2>My Orders</h2></div><span>{myOrders.length} orders</span></div>
              {myOrders.length ? myOrders.map((order) => <OrderCard key={order.id} order={order} />) : <EmptyState>No orders yet.</EmptyState>}
            </section>
          </>
        )}
      </section>

      {showAddListing && (
        <div className="portfolio-modal-backdrop" onClick={() => setShowAddListing(false)} role="presentation">
          <section
            aria-labelledby="add-listing-title"
            aria-modal="true"
            className="portfolio-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <h2 id="add-listing-title">Add a listing</h2>
            <form className="portfolio-form" onSubmit={addListing}>
              <label>Listing title<input maxLength={100} onChange={(event) => setListingTitle(event.target.value)} required value={listingTitle} /></label>
              <div className="portfolio-form-row">
                <label>Type
                  <select onChange={(event) => setListingCategory(event.target.value as DemoListing["category"])} value={listingCategory}>
                    <option value="house">House</option><option value="room">Room</option><option value="stand">Stand</option>
                  </select>
                </label>
                <label>Price (USD)<input min="1" onChange={(event) => setListingPrice(event.target.value)} required type="number" value={listingPrice} /></label>
              </div>
              <label>Location<input maxLength={100} onChange={(event) => setListingLocation(event.target.value)} placeholder="e.g. Avondale, Harare" required value={listingLocation} /></label>
              <label>Description<textarea maxLength={500} onChange={(event) => setListingDescription(event.target.value)} rows={3} value={listingDescription} /></label>
              <label>Image URL (optional)<input onChange={(event) => setListingImage(event.target.value)} type="url" value={listingImage} /></label>
              <div className="portfolio-modal-actions">
                <button className="portfolio-button portfolio-button-secondary" onClick={() => setShowAddListing(false)} type="button">Cancel</button>
                <button className="portfolio-button" type="submit">Add Listing</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

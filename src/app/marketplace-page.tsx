"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, House, MapPin, ShieldCheck } from "lucide-react";
import { createOrder } from "@/lib/demo-store";
import { useDemoData } from "@/lib/use-demo-data";
import { ListingMarketplace } from "./listing-marketplace";

export default function MarketplacePage() {
  const { user, listings, orders, ready, error, updateOrders } = useDemoData("customer");
  const [notice, setNotice] = useState("");

  function placeOrder(listing: (typeof listings)[number]) {
    if (!user) return;
    const nextOrders = [createOrder(listing, user), ...orders];
    if (updateOrders(nextOrders)) setNotice("Order placed successfully. Find it in your Customer dashboard.");
  }

  return (
    <main className="portfolio-page">
      <header className="portfolio-header">
        <Link aria-label="SIA Market home" className="portfolio-brand" href="/">
          <span className="portfolio-brand-mark">S</span>
          <span>SIA <b>MARKET</b></span>
        </Link>
        <nav className="portfolio-header-links" aria-label="Main navigation">
          <Link href="/customer">Customer</Link>
          <Link href="/landlord">Landlord</Link>
          <Link href="/driver">Driver</Link>
          <Link href="/company">Company</Link>
          <Link className="portfolio-login-link" href="/login">Log in / Sign up</Link>
        </nav>
      </header>

      <section className="portfolio-hero">
        <div className="portfolio-hero-content">
          <span className="portfolio-eyebrow"><MapPin size={15} aria-hidden="true" />HARARE · BULAWAYO · ZIMBABWE</span>
          <h1>Find a place to <span>call home.</span></h1>
          <p>Discover homes, rooms, and stands from local landlords. Simple, community-first property search built for Zimbabwe.</p>
          <a className="portfolio-button" href="#listings">Explore listings <ArrowRight size={17} aria-hidden="true" /></a>
          <div className="portfolio-trust-line"><ShieldCheck size={17} aria-hidden="true" /> Local listings, clear prices, direct connections</div>
        </div>
        <div className="portfolio-hero-art" aria-hidden="true">
          <div className="portfolio-hero-photo" />
          <div className="portfolio-hero-sticker"><House size={18} /><span><b>Find your next move</b><small>Homes across Zimbabwe</small></span></div>
        </div>
      </section>

      <section className="portfolio-content" id="listings">
        <div className="portfolio-section-heading">
          <div><p>THE MARKETPLACE</p><h2>Places worth coming home to</h2></div>
          <span>{ready ? `${listings.length} listings` : "Loading listings..."}</span>
        </div>
        {error && <p className="portfolio-feedback" role="status">{error}</p>}
        {notice && <p className="portfolio-feedback" role="status">{notice}</p>}
        {ready && user && (
          <ListingMarketplace listings={listings} onPlaceOrder={placeOrder} user={user} />
        )}
        {!ready && <p className="portfolio-empty-state">Loading local listings…</p>}
      </section>

      <footer className="portfolio-footer">
        <Link className="portfolio-brand" href="/"><span className="portfolio-brand-mark">S</span><span>SIA <b>MARKET</b></span></Link>
        <span>A local marketplace demo for Zimbabwe.</span>
      </footer>
    </main>
  );
}

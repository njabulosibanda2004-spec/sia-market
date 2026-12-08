"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { MapPin, Search, X } from "lucide-react";
import type { DemoListing, DemoUser } from "@/lib/demo-store";

type ListingCategory = "all" | DemoListing["category"];

const categories: { value: ListingCategory; label: string }[] = [
  { value: "all", label: "All listings" },
  { value: "house", label: "Houses" },
  { value: "room", label: "Rooms" },
  { value: "stand", label: "Stands" },
];

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(price);
}

export function ListingMarketplace({
  listings,
  user,
  onPlaceOrder,
}: {
  listings: DemoListing[];
  user: DemoUser;
  onPlaceOrder: (listing: DemoListing) => void;
}) {
  const [category, setCategory] = useState<ListingCategory>("all");
  const [search, setSearch] = useState("");
  const [selectedListing, setSelectedListing] = useState<DemoListing | null>(null);

  const visibleListings = useMemo(() => {
    const query = search.trim().toLowerCase();
    return listings.filter((listing) => {
      const matchesCategory = category === "all" || listing.category === category;
      const matchesSearch = !query
        || `${listing.title} ${listing.location} ${listing.description}`.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [category, listings, search]);

  function placeOrder() {
    if (!selectedListing) return;
    onPlaceOrder(selectedListing);
    setSelectedListing(null);
  }

  return (
    <>
      <section className="portfolio-marketplace" aria-label="Marketplace listings">
        <div className="marketplace-toolbar">
          <div className="marketplace-filter-list" aria-label="Listing categories">
            {categories.map((item) => (
              <button
                aria-pressed={category === item.value}
                className={category === item.value ? "selected" : ""}
                key={item.value}
                onClick={() => setCategory(item.value)}
                type="button"
              >
                {item.label}
              </button>
            ))}
          </div>
          <label className="marketplace-search">
            <Search size={18} aria-hidden="true" />
            <span className="visually-hidden">Search listings</span>
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search Harare, Bulawayo..."
              value={search}
            />
          </label>
        </div>

        {visibleListings.length === 0 ? (
          <p className="portfolio-empty-state">No listings match your search.</p>
        ) : (
          <div className="portfolio-listing-grid">
            {visibleListings.map((listing) => (
              <article className="portfolio-listing-card" key={listing.id}>
                <div className="portfolio-listing-image">
                  <Image
                    alt={listing.title}
                    height={480}
                    loading="lazy"
                    src={listing.image}
                    unoptimized
                    width={720}
                  />
                  <span>{listing.category}</span>
                </div>
                <div className="portfolio-listing-content">
                  <p className="portfolio-listing-location"><MapPin size={14} aria-hidden="true" />{listing.location}</p>
                  <h3>{listing.title}</h3>
                  <p className="portfolio-listing-owner">Listed by {listing.landlord_name}</p>
                  <div className="portfolio-listing-footer">
                    <strong>{formatPrice(listing.price)}<small>{listing.category === "stand" ? " · once-off" : " · monthly"}</small></strong>
                    <button className="portfolio-button portfolio-button-secondary" onClick={() => setSelectedListing(listing)} type="button">
                      View Details
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedListing && (
        <div
          className="portfolio-modal-backdrop"
          onClick={() => setSelectedListing(null)}
          role="presentation"
        >
          <section
            aria-labelledby="listing-details-title"
            aria-modal="true"
            className="portfolio-modal listing-details-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <button
              aria-label="Close listing details"
              className="portfolio-modal-close"
              onClick={() => setSelectedListing(null)}
              type="button"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <Image alt={selectedListing.title} height={520} src={selectedListing.image} unoptimized width={900} />
            <p className="portfolio-listing-location"><MapPin size={14} aria-hidden="true" />{selectedListing.location}</p>
            <span className="portfolio-category">{selectedListing.category}</span>
            <h2 id="listing-details-title">{selectedListing.title}</h2>
            <p>{selectedListing.description}</p>
            <p className="portfolio-listing-owner">Landlord: {selectedListing.landlord_name}</p>
            <div className="portfolio-modal-footer">
              <strong>{formatPrice(selectedListing.price)}<small>{selectedListing.category === "stand" ? " · once-off" : " · monthly"}</small></strong>
              <button className="portfolio-button" onClick={placeOrder} type="button">
                Place Order
              </button>
            </div>
            <small className="portfolio-demo-caption">Demo order placed as {user.name}.</small>
          </section>
        </div>
      )}
    </>
  );
}

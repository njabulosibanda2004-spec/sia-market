"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Bell, Check, ChevronDown, House, MapPin,
  Package, Search, ShieldCheck, ShoppingBag, Star, Truck,
  X, BarChart3
} from "lucide-react";
import InstallAppButton from "./install-app-button";
import { useSharedState } from "@/lib/use-shared-state";

type Role = "customer" | "company" | "landlord" | "driver";
type Product = {
  name: string;
  company: string;
  price: number;
  rating: number;
  distance: string;
  pickupAddress: string;
  tone: string;
  stock: number;
  category: string;
};
type HouseListing = {
  title: string;
  location: string;
  price: number;
  deposit: number;
  rooms: number;
  rating: number;
  tone: string;
};
type HouseBooking = {
  id: string;
  houseTitle: string;
  location: string;
  price: number;
  deposit: number;
  customerName: string;
  customerPhone: string;
  moveInDate: string;
  status: "pending" | "accepted" | "rejected";
  paymentStatus: "unpaid" | "paid";
};
type DriverOffer = {
  id: string;
  driverName: string;
  price: number;
};
type DeliveryJob = {
  id: string;
  orderId?: string;
  location: string;
  description: string;
  details: string;
  pickupName?: string;
  pickupAddress?: string;
  customerName?: string;
  customerPhone?: string;
  address?: string;
  instructions?: string;
  aiDispatched?: boolean;
  offers: DriverOffer[];
  selectedOfferId?: string;
  status: "available" | "accepted" | "delivering" | "delivered";
  driverProgress?: number;
};
type CompanyOrder = {
  id: string;
  company: string;
  items: string;
  amount: number;
  pickupAddress: string;
  customerName: string;
  customerPhone: string;
  address: string;
  instructions: string;
  status: "pending" | "accepted" | "rejected";
  paymentStatus: "unpaid" | "paid";
};
type PaymentRequest = {
  kind: "product" | "house";
  id: string;
  amount: number;
  description: string;
};

const roleMeta: Record<Role, { label: string; appName: string }> = {
  customer: { label: "SIA MARKET", appName: "SIA CUSTOMER" },
  company: { label: "SIA BUSINESS", appName: "SIA COMPANY" },
  landlord: { label: "SIA LANDLORD", appName: "SIA LANDLORD" },
  driver: { label: "SIA DRIVER", appName: "SIA DRIVER" },
};

const products: Product[] = [
  { name: "Cement 50kg", company: "BuildIt Zimbabwe", price: 12, rating: 4.8, distance: "2.1 km", pickupAddress: "Harare (sample location)", tone: "orange", stock: 100, category: "Building" },
  { name: "Rice 10kg", company: "Fresh Choice", price: 8.5, rating: 4.7, distance: "3.4 km", pickupAddress: "Harare (sample location)", tone: "amber", stock: 64, category: "Food" },
  { name: "School Desk", company: "EduPro Supplies", price: 75, rating: 4.6, distance: "4.8 km", pickupAddress: "Harare (sample location)", tone: "blue", stock: 18, category: "School" },
  { name: "Solar Light", company: "Harare Green Energy", price: 25, rating: 4.9, distance: "5.2 km", pickupAddress: "Harare (sample location)", tone: "green", stock: 32, category: "Health" },
  { name: "Maize Meal 10kg", company: "Bulawayo Fresh Market", price: 9.5, rating: 4.7, distance: "1.8 km", pickupAddress: "Bulawayo (sample location)", tone: "amber", stock: 48, category: "Food" },
];

const houses: HouseListing[] = [
  { title: "1 Room Mufakose", location: "Mufakose, Harare", price: 60, deposit: 20, rooms: 1, rating: 4.7, tone: "green" },
  { title: "2 Rooms Avondale", location: "Avondale, Harare", price: 150, deposit: 50, rooms: 2, rating: 4.9, tone: "purple" },
  { title: "Student Cottage", location: "Near UZ", price: 80, deposit: 25, rooms: 1, rating: 4.8, tone: "orange" },
  { title: "1 Room Nkulumane", location: "Nkulumane, Bulawayo", price: 55, deposit: 20, rooms: 1, rating: 4.6, tone: "green" },
];

const categories = ["Food", "Building", "School", "Farming", "Health", "Clothes"];
const emptyCartItems: Record<string, number> = {};
const emptyCustomerOrderIds: string[] = [];
const emptyBookings: HouseBooking[] = [];
const emptyCustomerBookingIds: string[] = [];
const emptyDriverPrices: Record<string, string> = {};
const emptyOrders: CompanyOrder[] = [];
const emptyJobs: DeliveryJob[] = [];

function StatCard({ label, value, change }: { label: string; value: string; change?: string }) {
  return (
    <div className="stat-card">
      <p>{label}</p>
      <div><strong>{value}</strong>{change && <span>{change}</span>}</div>
    </div>
  );
}

function MapPanel({ compact = false, job }: { compact?: boolean; job?: DeliveryJob }) {
  const progress = job?.driverProgress ?? 0;
  const driverLeft = 19 + progress * 0.62;
  const driverTop = 70 - progress * 0.41;

  return (
    <div className={`map-panel ${compact ? "compact" : ""} route-map`}>
      <div className="map-grid" />
      <div className="road r1" /><div className="road r2" /><div className="road r3" />
      <svg className="route" viewBox="0 0 500 250" preserveAspectRatio="none" aria-hidden="true">
        <path d="M95 175 C150 170 160 95 235 105 S330 185 405 72" />
      </svg>
      <div className="map-point pickup-point"><span className="map-marker">S</span><b>{job?.pickupName ?? "Supplier"}</b><small>{job?.pickupAddress ?? "Supplier location"}</small></div>
      <div className="map-point destination-point"><span className="map-marker destination-marker">D</span><b>Customer</b><small>{job?.address ?? "Delivery address"}</small></div>
      {job && (job.status === "accepted" || job.status === "delivering" || job.status === "delivered") && (
        <div className="map-point driver-point" style={{ left: `${driverLeft}%`, top: `${driverTop}%` }}><span className="map-marker driver-marker">D</span><b>Driver</b><small>{job.status === "delivered" ? "Delivered" : job.status === "delivering" ? `${progress}% of route` : "At supplier"}</small></div>
      )}
      {!compact && (
        <div className="map-card">
          <span className="live-dot" /> <b>{job ? job.status === "delivered" ? "Delivered" : job.status === "delivering" ? "Driver on the way" : job.status === "accepted" ? "Driver assigned" : "Route preview" : "Live operations"}</b><small>{job ? `${job.pickupName ?? "Supplier"} → customer` : "Bulawayo"}</small>
        </div>
      )}
      {job && <p className="map-disclaimer">Schematic route preview · use the address for exact directions</p>}
    </div>
  );
}

export default function MarketRoleApp({ initialRole }: { initialRole: Role }) {
  const role = initialRole;
  const [marketTab, setMarketTab] = useState<"shop" | "houses">("shop");
  const [query, setQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [productList, setProductList] = useSharedState("sia-market:products:v1", products);
  const [houseList, setHouseList] = useSharedState("sia-market:houses:v1", houses);
  const [cartItems, setCartItems] = useSharedState("sia-market:cart:v1", emptyCartItems);
  const [showCart, setShowCart] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [hasNotifications, setHasNotifications] = useState(true);
  const [notice, setNotice] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [customerOrderIds, setCustomerOrderIds] = useSharedState("sia-market:customer-orders:v1", emptyCustomerOrderIds);
  const [bookings, setBookings] = useSharedState("sia-market:bookings:v1", emptyBookings);
  const [customerBookingIds, setCustomerBookingIds] = useSharedState("sia-market:customer-bookings:v1", emptyCustomerBookingIds);
  const [bookingName, setBookingName] = useState("");
  const [bookingPhone, setBookingPhone] = useState("");
  const [moveInDate, setMoveInDate] = useState("");
  const [paymentRequest, setPaymentRequest] = useState<PaymentRequest | null>(null);
  const [driverName, setDriverName] = useSharedState("sia-market:driver-name:v1", "");
  const [driverAvailable, setDriverAvailable] = useSharedState("sia-market:driver-available:v1", true);
  const [driverPrices, setDriverPrices] = useSharedState("sia-market:driver-prices:v1", emptyDriverPrices);
  const [formMode, setFormMode] = useState<"product" | "house" | null>(null);
  const [formName, setFormName] = useState("");
  const [formLocation, setFormLocation] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formDeposit, setFormDeposit] = useState("");
  const [formCategory, setFormCategory] = useState("Building");
  const [selectedHouse, setSelectedHouse] = useState<HouseListing | null>(null);
  const [orders, setOrders] = useSharedState("sia-market:orders:v1", emptyOrders);
  const [jobs, setJobs] = useSharedState("sia-market:jobs:v1", emptyJobs);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const meta = roleMeta[role];
  const cartCount = Object.values(cartItems).reduce((total, count) => total + count, 0);
  const cartTotal = productList.reduce((total, product) => total + product.price * (cartItems[product.name] ?? 0), 0);
  const visibleProducts = productList.filter((product) =>
    product.name.toLowerCase().includes(query.toLowerCase()) &&
    (!selectedCategory || product.category === selectedCategory)
  );
  const visibleHouses = houseList.filter((house) =>
    `${house.title} ${house.location}`.toLowerCase().includes(locationQuery.toLowerCase())
  );
  const customerOrders = orders.filter((order) => customerOrderIds.includes(order.id));
  const customerBookings = bookings.filter((booking) => customerBookingIds.includes(booking.id));
  const driverMapJob = jobs.find((job) => job.status !== "delivered") ?? jobs[0];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setJobs((current) => current.map((job) => {
        if (job.status !== "delivering") return job;
        const progress = Math.min((job.driverProgress ?? 0) + 2, 100);
        return { ...job, driverProgress: progress, status: progress === 100 ? "delivered" : "delivering" };
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [setJobs]);

  function openListingForm(mode: "product" | "house") {
    setFormName("");
    setFormLocation("");
    setFormPrice("");
    setFormDeposit("");
    setFormMode(mode);
  }

  function openHouseBooking(house: HouseListing) {
    setBookingName("");
    setBookingPhone("");
    setMoveInDate("");
    setSelectedHouse(house);
  }

  function submitListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const price = Number(formPrice);
    if (!formName.trim() || !Number.isFinite(price) || price <= 0) return;

    if (formMode === "product") {
      setProductList((current) => [...current, {
        name: formName.trim(),
        company: "Your business",
        price,
        rating: 0,
        distance: "New listing",
        pickupAddress: formLocation.trim(),
        tone: "green",
        stock: 1,
        category: formCategory,
      }]);
      setNotice(`${formName.trim()} was added to your product listings.`);
    } else {
      const deposit = Number(formDeposit);
      if (!Number.isFinite(deposit) || deposit <= 0) return;
      setHouseList((current) => [...current, {
        title: formName.trim(),
        location: formLocation.trim(),
        price,
        deposit,
        rooms: 1,
        rating: 0,
        tone: "green",
      }]);
      setNotice(`${formName.trim()} was added to your house listings.`);
    }

    setFormMode(null);
  }

  function decideCompanyOrder(id: string, accepted: boolean) {
    const order = orders.find((item) => item.id === id);
    if (!order || order.status !== "pending") return;

    setOrders((current) => current.map((item) =>
      item.id === id ? { ...item, status: accepted ? "accepted" : "rejected" } : item
    ));

    if (accepted) {
      setNotice(`Order accepted. The customer needs to pay $${order.amount.toFixed(2)} before drivers are notified.`);
      return;
    }

    setNotice(`Order from ${order.customerName} rejected.`);
  }

  function submitHouseBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedHouse) return;

    const booking: HouseBooking = {
      id: `booking-${crypto.randomUUID()}`,
      houseTitle: selectedHouse.title,
      location: selectedHouse.location,
      price: selectedHouse.price,
      deposit: selectedHouse.deposit,
      customerName: bookingName.trim(),
      customerPhone: bookingPhone.trim(),
      moveInDate,
      status: "pending",
      paymentStatus: "unpaid",
    };
    setBookings((current) => [booking, ...current]);
    setCustomerBookingIds((current) => [booking.id, ...current]);
    setSelectedHouse(null);
    setBookingName("");
    setBookingPhone("");
    setMoveInDate("");
    setNotice(`Booking request for ${booking.houseTitle} sent to the landlord.`);
  }

  function decideBooking(id: string, accepted: boolean) {
    const booking = bookings.find((item) => item.id === id);
    if (!booking || booking.status !== "pending") return;
    setBookings((current) => current.map((item) =>
      item.id === id ? { ...item, status: accepted ? "accepted" : "rejected" } : item
    ));
    setNotice(accepted
      ? `${booking.houseTitle} booking accepted. The customer must pay the $${booking.deposit.toFixed(2)} deposit.`
      : `${booking.houseTitle} booking rejected.`);
  }

  function submitDriverOffer(event: FormEvent<HTMLFormElement>, job: DeliveryJob) {
    event.preventDefault();
    const price = Number(driverPrices[job.id]);
    const name = driverName.trim();
    if (!name || !Number.isFinite(price) || price <= 0 || job.status !== "available") return;

    const offer = { id: `offer-${crypto.randomUUID()}`, driverName: name, price };
    setJobs((current) => current.map((item) => item.id !== job.id ? item : {
      ...item,
      offers: item.offers.some((existing) => existing.driverName.toLowerCase() === name.toLowerCase())
        ? item.offers.map((existing) => existing.driverName.toLowerCase() === name.toLowerCase() ? offer : existing)
        : [...item.offers, offer],
    }));
    setDriverPrices((current) => ({ ...current, [job.id]: "" }));
    setNotice(`Your $${price.toFixed(2)} delivery price was sent to the customer.`);
  }

  function chooseDriverOffer(jobId: string, offerId: string) {
    const job = jobs.find((item) => item.id === jobId);
    if (!job || job.status !== "available" || !job.offers.some((offer) => offer.id === offerId)) return;
    setJobs((current) => current.map((item) => item.id === jobId
      ? { ...item, status: "accepted", selectedOfferId: offerId, driverProgress: 0 }
      : item
    ));
    setNotice("Driver selected. Your delivery is confirmed.");
  }

  function startDelivery(id: string) {
    setJobs((current) => current.map((job) => job.id === id ? { ...job, status: "delivering", driverProgress: 0 } : job));
    setNotice("Delivery started. Your demo location will update on the customer map.");
  }

  function confirmDemoPayment() {
    if (!paymentRequest) return;

    if (paymentRequest.kind === "product") {
      const order = orders.find((item) => item.id === paymentRequest.id);
      if (!order || order.status !== "accepted" || order.paymentStatus === "paid") return;
      setOrders((current) => current.map((item) =>
        item.id === order.id ? { ...item, paymentStatus: "paid" } : item
      ));
      const deliveryJob: DeliveryJob = {
        id: `delivery-${order.id}`,
        orderId: order.id,
        location: order.address,
        description: order.items,
        details: `Order total $${order.amount.toFixed(2)}`,
        pickupName: order.company,
        pickupAddress: order.pickupAddress,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        address: order.address,
        instructions: order.instructions,
        aiDispatched: true,
        offers: [],
        status: "available",
        driverProgress: 0,
      };
      setJobs((current) => current.some((job) => job.orderId === order.id) ? current : [deliveryJob, ...current]);
      setNotice(`Payment confirmed. AI sent your order to drivers for delivery prices.`);
    } else {
      const booking = bookings.find((item) => item.id === paymentRequest.id);
      if (!booking || booking.status !== "accepted" || booking.paymentStatus === "paid") return;
      setBookings((current) => current.map((item) =>
        item.id === booking.id ? { ...item, paymentStatus: "paid" } : item
      ));
      setNotice(`The $${booking.deposit.toFixed(2)} deposit is paid. Your house booking is confirmed.`);
    }

    setPaymentRequest(null);
  }

  function submitCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (cartCount === 0) return;

    const ordersByCompany = new Map<string, { lines: string[]; amount: number; pickupAddress: string }>();
    for (const [name, count] of Object.entries(cartItems)) {
      if (count <= 0) continue;
      const product = productList.find((item) => item.name === name);
      if (!product) continue;

      const group = ordersByCompany.get(product.company) ?? {
        lines: [],
        amount: 0,
        pickupAddress: product.pickupAddress,
      };
      group.lines.push(`${count} × ${product.name}`);
      group.amount += product.price * count;
      ordersByCompany.set(product.company, group);
    }

    const newOrders: CompanyOrder[] = Array.from(ordersByCompany, ([company, group]) => {
      return {
        id: `order-${crypto.randomUUID()}`,
        company,
        items: group.lines.join(", "),
        amount: group.amount,
        pickupAddress: group.pickupAddress,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        address: deliveryAddress.trim(),
        instructions: deliveryInstructions.trim(),
        status: "pending",
        paymentStatus: "unpaid",
      };
    });

    if (newOrders.length === 0) return;
    setOrders((current) => [...newOrders, ...current]);
    setCustomerOrderIds(newOrders.map((order) => order.id));
    setCartItems({});
    setCheckoutOpen(false);
    setShowCart(false);
    setNotice("Order sent to the company for approval. Drivers receive delivery details after it is accepted.");
  }

  function orderProduct(product: Product) {
    setCartItems((current) => ({ ...current, [product.name]: (current[product.name] ?? 0) + 1 }));
    setCheckoutOpen(true);
    setShowCart(false);
    setShowNotifications(false);
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">S</div><strong>{meta.appName}</strong></div>
        <nav>
          <Link href="/" aria-label="Return to the SIA apps hub">
            <ArrowLeft size={20} /><span>All apps</span>
          </Link>
        </nav>
        <div className="sidebar-user"><div className="avatar">TM</div><div><b>Tatenda M.</b><small>Bulawayo, Zimbabwe</small></div></div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div><p>Welcome back</p><h1>{meta.label}</h1></div>
          <div className="top-actions">
            {role === "customer" && <button className="icon-button" aria-label="Search marketplace" onClick={() => {
              setMarketTab("shop");
              window.setTimeout(() => searchInputRef.current?.focus(), 0);
            }}><Search size={18} /></button>}
            <button className="icon-button" aria-label="Notifications" aria-expanded={showNotifications} onClick={() => {
              setShowNotifications((shown) => !shown);
              setShowCart(false);
            }}><Bell size={18} />{hasNotifications && <span className="notification-dot" />}</button>
            {role === "customer" && <button className="cart-button" aria-label={`Open cart, ${cartCount} items`} aria-expanded={showCart} onClick={() => {
              setShowCart((shown) => !shown);
              setShowNotifications(false);
            }}><ShoppingBag size={18} /><span>{cartCount}</span></button>}
            {showNotifications && <div className="header-popover"><div className="popover-heading"><b>Notifications</b><button aria-label="Close notifications" onClick={() => setShowNotifications(false)}><X size={16} /></button></div><p>You&apos;re all caught up on your latest marketplace updates.</p><button className="popover-action" onClick={() => {
              setHasNotifications(false);
              setShowNotifications(false);
              setNotice("Notifications marked as read.");
            }}>Mark all as read</button></div>}
            {showCart && <div className="header-popover cart-popover"><div className="popover-heading"><b>Your cart</b><button aria-label="Close cart" onClick={() => setShowCart(false)}><X size={16} /></button></div>
              {cartCount === 0 ? <p>Your cart is empty. Add a product to get started.</p> : <>
                <ul className="cart-list">{Object.entries(cartItems).filter(([, count]) => count > 0).map(([name, count]) => {
                  const item = productList.find((product) => product.name === name);
                  return item && <li key={name}><span>{name} × {count}</span><b>${(item.price * count).toFixed(2)}</b></li>;
                })}</ul>
                <div className="cart-total"><span>Total</span><b>${cartTotal.toFixed(2)}</b></div>
                <button className="popover-action" onClick={() => setCheckoutOpen(true)}>Checkout</button>
              </>}
            </div>}
          </div>
        </header>

        {notice && <div className="notice-banner" role="status">{notice}<button aria-label="Dismiss message" onClick={() => setNotice("")}><X size={16} /></button></div>}

        {role === "customer" && (
          <div className="role-view">
            <div className="market-tabs">
              <button className={marketTab === "shop" ? "active" : ""} onClick={() => setMarketTab("shop")}><ShoppingBag size={17} /> Shop products</button>
              <button className={marketTab === "houses" ? "active" : ""} onClick={() => setMarketTab("houses")}><House size={17} /> Find a house</button>
            </div>
            {marketTab === "shop" ? (
              <>
                <div className="hero-search">
                  <div><span>What do you need today?</span><h2>Find the best deals near you</h2></div>
                  <label><Search size={19} /><input ref={searchInputRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cement, food, school..." /></label>
                </div>
                <div className="category-row">
                  {categories.map((name, i) => <button key={name} className={selectedCategory === name ? "selected" : ""} aria-pressed={selectedCategory === name} onClick={() => setSelectedCategory((current) => current === name ? "" : name)}><span className={`category-icon c${i}`}>{name[0]}</span>{name}</button>)}
                </div>
                <div className="section-heading"><div><p>Available nearby</p><h2>Popular products</h2></div><button onClick={() => {
                  setSelectedCategory("");
                  setQuery("");
                }}>View all <ChevronDown size={15} /></button></div>
                <div className="product-grid">
                  {visibleProducts.map((product) => (
                    <article className="product-card" key={product.name}>
                      <div className={`product-image ${product.tone}`}><Package size={42} /><span>{product.stock} in stock</span></div>
                      <div className="product-info"><small>{product.company}</small><h3>{product.name}</h3><div className="rating"><Star size={14} fill="currentColor" /> {product.rating || "New"} <span><MapPin size={13} /> {product.distance}</span></div><div className="price-row"><strong>${product.price}</strong><div className="product-actions"><button className="order-now" onClick={() => orderProduct(product)}>Order now</button><button aria-label={`Add ${product.name} to cart`} onClick={() => {
                        setCartItems((current) => ({ ...current, [product.name]: (current[product.name] ?? 0) + 1 }));
                        setNotice(`${product.name} added to your cart.`);
                      }}><span>+</span></button></div></div></div>
                    </article>
                  ))}
                  {visibleProducts.length === 0 && <p className="empty-state">No products match your search. Try another term or choose View all.</p>}
                </div>
              </>
            ) : (
              <>
                <div className="hero-search houses-hero"><div><span>Find your next home</span><h2>Rooms and houses near you</h2></div><label><MapPin size={19} /><input type="search" value={locationQuery} onChange={(e) => setLocationQuery(e.target.value)} placeholder="Location, university or price" /></label></div>
                <div className="house-grid">{visibleHouses.map((house) => (
                  <article className="house-card" key={`${house.title}-${house.location}`}>
                    <div className={`house-image ${house.tone}`}><House size={48} /><span>Available</span></div>
                    <div className="house-info"><small><MapPin size={13} /> {house.location}</small><h3>{house.title}</h3><div className="rating"><Star size={14} fill="currentColor" /> {house.rating || "New"}</div><small>Deposit: ${house.deposit.toFixed(2)}</small><div className="price-row"><strong>${house.price}<small>/ month</small></strong><button onClick={() => openHouseBooking(house)}>Book</button></div></div>
                  </article>
                ))}
                  {visibleHouses.length === 0 && <p className="empty-state">No houses match that location. Try another search.</p>}
                </div>
              </>
            )}
            {customerOrders.map((order) => {
              const deliveryJob = jobs.find((job) => job.orderId === order.id);
              const mapJob: DeliveryJob = deliveryJob ?? {
                id: order.id,
                location: order.address,
                description: order.items,
                details: `Order total $${order.amount.toFixed(2)}`,
                pickupName: order.company,
                pickupAddress: order.pickupAddress,
                address: order.address,
                offers: [],
                status: "available",
              };
              const status = order.status === "rejected" ? "Company declined" :
                order.status === "pending" ? "Waiting for company approval" :
                  order.paymentStatus === "unpaid" ? "Payment required" :
                    !deliveryJob ? "Preparing driver offers" :
                      deliveryJob.status === "available" ? deliveryJob.offers.length ? "Choose a driver" : "Waiting for driver prices" :
                      deliveryJob.status === "accepted" ? "Driver assigned" :
                        deliveryJob.status === "delivering" ? "On the way" : "Delivered";
              const selectedOffer = deliveryJob?.offers.find((offer) => offer.id === deliveryJob.selectedOfferId);

              return <section className="panel customer-tracking" key={order.id}>
                <div className="panel-heading"><div><p>Your order · {order.company}</p><h2>Supplier and driver map</h2></div><strong className="delivery-status">{status}</strong></div>
                <MapPanel job={mapJob} />
                {order.status === "accepted" && order.paymentStatus === "unpaid" && <div className="customer-payment-action"><p>Company accepted your order. Pay the full product amount of <b>${order.amount.toFixed(2)}</b> to request driver prices.</p><button className="accept" onClick={() => setPaymentRequest({ kind: "product", id: order.id, amount: order.amount, description: `Full product payment to ${order.company}` })}>Pay ${order.amount.toFixed(2)} for products</button></div>}
                {order.paymentStatus === "paid" && deliveryJob?.status === "available" && <div className="driver-offers">
                  <h3>Choose a delivery price</h3>
                  {deliveryJob.offers.length === 0 ? <p>Waiting for drivers to send their delivery prices.</p> : deliveryJob.offers.map((offer) => <div className="driver-offer" key={offer.id}><div><b>{offer.driverName}</b><small>Delivery fee</small></div><strong>${offer.price.toFixed(2)}</strong><button className="accept" onClick={() => chooseDriverOffer(deliveryJob.id, offer.id)}>Choose driver</button></div>)}
                </div>}
                {selectedOffer && <p className="tracking-note">Selected driver: {selectedOffer.driverName} · Delivery fee: ${selectedOffer.price.toFixed(2)}</p>}
                <p className="tracking-note">{order.status === "pending" ? "The company must accept your order before payment." : order.paymentStatus === "paid" ? "Product payment is complete. Select a driver's price to confirm delivery." : "Driver location updates in this demo after a driver starts delivery."}</p>
              </section>;
            })}
            {customerBookings.map((booking) => (
              <section className="panel customer-booking-status" key={booking.id}>
                <div className="customer-booking-summary"><p>Your house booking</p><h2>{booking.houseTitle}</h2><small>{booking.location} · Move in {booking.moveInDate} · Deposit ${booking.deposit.toFixed(2)}</small></div>
                {booking.status === "accepted" && booking.paymentStatus === "unpaid" ? <button className="accept" onClick={() => setPaymentRequest({ kind: "house", id: booking.id, amount: booking.deposit, description: `House deposit for ${booking.houseTitle}` })}>Pay ${booking.deposit.toFixed(2)} deposit</button> : <strong className={`booking-status ${booking.status}`}>{booking.status === "pending" ? "Waiting for landlord" : booking.status === "rejected" ? "Booking declined" : booking.paymentStatus === "paid" ? "Deposit paid · booking confirmed" : "Booking accepted"}</strong>}
              </section>
            ))}
          </div>
        )}

        {role === "company" && (
          <div className="role-view">
            <div className="verified-line"><ShieldCheck size={18} /> Business verified <span>Green Tick</span></div>
            <div className="stats-grid"><StatCard label="Today's orders" value="20" change="+12%" /><StatCard label="Today's money" value="$240" change="+8%" /><StatCard label="Monday payout" value="$210" /><StatCard label="Store rating" value="4.8" change="32 reviews" /></div>
            <section className="panel company-products-panel">
              <div className="panel-heading"><div><p>Inventory</p><h2>Your products</h2></div><button onClick={() => openListingForm("product")}>Add product</button></div>
              {productList.length === 0 ? <p className="empty-state">No products listed yet. Add a product to get started.</p> : productList.map((product) => (
                <article className="company-product-row" key={`${product.company}-${product.name}`}>
                  <div><b>{product.name}</b><small>{product.category} · {product.pickupAddress}</small></div>
                  <strong>${product.price.toFixed(2)}</strong>
                  <span>{product.stock} in stock</span>
                </article>
              ))}
            </section>
            <div className="dashboard-grid">
              <section className="panel orders-panel"><div className="panel-heading"><div><p>Customer orders</p><h2>Orders from customers</h2></div></div>
                {orders.length === 0 ? <p className="empty-state">No customer orders yet. Orders placed from the marketplace will appear here.</p> : orders.map((order) => (
                  <article className="company-order-card" key={order.id}>
                    <div className="company-order-heading"><div><small>{order.status === "pending" ? "Needs approval" : order.status === "rejected" ? "Rejected" : order.paymentStatus === "paid" ? "Paid · AI dispatched to drivers" : "Accepted · awaiting payment"} · {order.id}</small><b>{order.company}</b></div><strong>${order.amount.toFixed(2)}</strong></div>
                    <p className="company-order-items">{order.items}</p>
                    <div className="company-order-details"><span>Customer: {order.customerName} · {order.customerPhone}</span><span>Pickup: {order.pickupAddress}</span><span>Deliver to: {order.address}</span>{order.instructions && <span>Directions: {order.instructions}</span>}</div>
                    {order.status === "pending" && <div className="company-order-actions"><button className="accept" onClick={() => decideCompanyOrder(order.id, true)}><Check size={15} /> Accept order</button><button className="reject" onClick={() => decideCompanyOrder(order.id, false)}><X size={15} /> Reject</button></div>}
                    {order.status === "accepted" && <p className="dispatch-confirmation">{order.paymentStatus === "paid" ? "AI shared the customer, pickup, and delivery details with available drivers." : "Waiting for customer payment before sending this job to drivers."}</p>}
                  </article>
                ))}
              </section>
              <section className="panel ai-panel"><div className="panel-heading"><div><p>AI advice</p><h2>Order dispatch</h2></div></div><div className="insight"><Truck size={22} /><div><b>Drivers get jobs after approval</b><small>Accept an order to share its pickup, customer contact, and delivery address with drivers.</small></div></div><div className="insight"><BarChart3 size={22} /><div><b>Lower cement price to $11.50</b><small>Projected 20 more orders this week</small></div></div></section>
            </div>
          </div>
        )}

        {role === "landlord" && (
          <div className="role-view"><div className="stats-grid"><StatCard label="Listed houses" value={String(houseList.length)} /><StatCard label="Tenant bookings" value={String(bookings.length)} change="+3" /><StatCard label="Rent payouts" value="$180" /><StatCard label="Views" value="200" change="+18%" /></div>
            <div className="dashboard-grid">
              <section className="panel landlord-properties"><div className="panel-heading"><div><p>Rental inventory</p><h2>Your houses</h2></div><button onClick={() => openListingForm("house")}>Add house</button></div>
                {houseList.length === 0 ? <p className="empty-state">No houses listed yet. Add a house to get started.</p> : houseList.map((house) => (
                  <article className="landlord-property-row" key={`${house.title}-${house.location}`}>
                    <div><b>{house.title}</b><small>{house.location} · {house.rooms} room{house.rooms === 1 ? "" : "s"}</small></div>
                    <strong>${house.price}<small>/ month</small></strong>
                  </article>
                ))}
              </section>
              <section className="panel"><div className="panel-heading"><div><p>Tenant management</p><h2>House bookings and tenants</h2></div></div>
              {bookings.length === 0 ? <p className="empty-state">No booking requests yet. Customer booking requests will appear here.</p> : bookings.map((booking) => (
                <article className="landlord-booking" key={booking.id}>
                  <div className="landlord-booking-details"><div><b>{booking.customerName}</b><small>{booking.customerPhone}</small></div><strong>${booking.price}<small>/ month</small></strong></div>
                  <p>{booking.houseTitle} · {booking.location}</p>
                  <small>Requested move-in: {booking.moveInDate}</small>
                  {booking.status === "pending" ? <div className="company-order-actions"><button className="accept" onClick={() => decideBooking(booking.id, true)}><Check size={15} /> Accept booking</button><button className="reject" onClick={() => decideBooking(booking.id, false)}><X size={15} /> Reject</button></div> : <p className={`booking-status ${booking.status}`}>{booking.status === "accepted" ? booking.paymentStatus === "paid" ? "Deposit paid · booking confirmed" : `Accepted · awaiting $${booking.deposit.toFixed(2)} deposit` : "Booking declined"}</p>}
                </article>
              ))}
              </section>
              <section className="panel"><div className="panel-heading"><div><p>AI advice</p><h2>Booking tips</h2></div></div><div className="insight"><House size={22} /><div><b>Add WiFi photos</b><small>Could increase bookings by 40%</small></div></div></section>
            </div>
          </div>
        )}

        {role === "driver" && (
          <div className="role-view">
            <div className="stats-grid"><StatCard label="Today's trips" value="10" /><StatCard label="Today's earnings" value="$45" /><StatCard label="This week" value="$250" /><StatCard label="Driver rating" value="4.8" /></div>
            <div className="dashboard-grid driver-grid">
              <section className="panel">
                <div className="panel-heading"><div><p>{driverAvailable ? "Available now" : "Currently offline"}</p><h2>Delivery offers</h2></div><button className={`availability-toggle ${driverAvailable ? "online" : "offline"}`} type="button" aria-pressed={driverAvailable} onClick={() => setDriverAvailable((available) => !available)}>{driverAvailable ? "Go offline" : "Go online"}</button></div>
                <label className="driver-name-field">Your driver name<input required value={driverName} onChange={(event) => setDriverName(event.target.value)} placeholder="Enter your name" /></label>
                {jobs.length === 0 ? <p className="empty-state">No delivery jobs yet. Companies must accept orders and customers must pay first.</p> : jobs.map((job) => {
                  const selectedOffer = job.offers.find((offer) => offer.id === job.selectedOfferId);
                  const isSelectedDriver = selectedOffer?.driverName.toLowerCase() === driverName.trim().toLowerCase();
                  return <div className="driver-offer-job" key={job.id}>
                    <div className="job-card">
                      <div>{job.aiDispatched && <small className="ai-dispatch-label">AI dispatched</small>}<small>{job.address ? `Deliver to: ${job.address}` : job.location}</small><b>{job.description}</b><span>{job.details}</span>{job.pickupName && <small>Pickup: {job.pickupName} · {job.pickupAddress}</small>}{job.customerName && <small>Customer: {job.customerName} · {job.customerPhone}</small>}{job.instructions && <small>Delivery instructions: {job.instructions}</small>}
                        {job.status === "accepted" && <small className="job-status">Customer selected {selectedOffer?.driverName} · ${selectedOffer?.price.toFixed(2)}</small>}
                        {job.status === "delivering" && <small className="job-status">On the way · {job.driverProgress ?? 0}%</small>}
                        {job.status === "delivered" && <small className="job-status">Delivered</small>}
                      </div>
                      <div>{job.status === "accepted" && isSelectedDriver ? <button className="accept" onClick={() => startDelivery(job.id)}><Truck size={15} /> Start delivery</button> : job.status === "delivering" && isSelectedDriver ? <span className="job-status">In progress</span> : job.status === "delivered" ? <span className="job-status">Complete</span> : job.status === "accepted" ? <span className="job-status">Assigned to {selectedOffer?.driverName}</span> : <span className="job-status">{job.offers.length} driver price{job.offers.length === 1 ? "" : "s"} sent</span>}</div>
                    </div>
                    {job.status === "available" && <form className="driver-price-form" onSubmit={(event) => submitDriverOffer(event, job)}>
                      <label>Delivery price ($)<input type="number" min="0.01" step="0.01" required value={driverPrices[job.id] ?? ""} onChange={(event) => setDriverPrices((current) => ({ ...current, [job.id]: event.target.value }))} placeholder="Enter your price" /></label>
                      <button className="accept" type="submit" disabled={!driverName.trim() || !driverAvailable}>Send price</button>
                    </form>}
                  </div>;
                })}
              </section>
              <section className="panel map-panel-holder"><div className="panel-heading"><div><p>Directions</p><h2>{driverMapJob?.status === "delivering" ? "Delivery in progress" : "Pickup to customer"}</h2></div></div>{driverMapJob ? <MapPanel job={driverMapJob} /> : <p className="empty-state">A delivery map will appear when a customer pays for an accepted order.</p>}</section>
            </div>
          </div>
        )}

      </section>

      {checkoutOpen && <div className="modal-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget) setCheckoutOpen(false);
      }}>
        <section className="action-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-modal-title">
          <div className="modal-heading"><h2 id="checkout-modal-title">Delivery details</h2><button aria-label="Close checkout" onClick={() => setCheckoutOpen(false)}><X size={18} /></button></div>
          <p className="checkout-summary">{cartCount} item{cartCount === 1 ? "" : "s"} · Total ${cartTotal.toFixed(2)}</p>
          <form onSubmit={submitCheckout}>
            <label>Your full name<input autoFocus autoComplete="name" required value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="e.g. Tatenda Moyo" /></label>
            <label>Phone number<input type="tel" autoComplete="tel" minLength={7} required value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="e.g. +263 77 123 4567" /></label>
            <label>Delivery address and suburb<input autoComplete="street-address" required value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} placeholder="Street, stand number, suburb and city" /></label>
            <label>Directions for the driver (optional)<textarea rows={3} value={deliveryInstructions} onChange={(event) => setDeliveryInstructions(event.target.value)} placeholder="Nearby landmark, gate instructions..." /></label>
            <div className="modal-actions"><button type="button" className="cancel-button" onClick={() => setCheckoutOpen(false)}>Cancel</button><button type="submit" className="accept">Send order to company</button></div>
          </form>
        </section>
      </div>}

      {paymentRequest && <div className="modal-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget) setPaymentRequest(null);
      }}>
        <section className="action-modal" role="dialog" aria-modal="true" aria-labelledby="payment-modal-title">
          <div className="modal-heading"><h2 id="payment-modal-title">Confirm payment</h2><button aria-label="Close payment" onClick={() => setPaymentRequest(null)}><X size={18} /></button></div>
          <p>{paymentRequest.description}</p>
          <p className="payment-amount">Amount due: <strong>${paymentRequest.amount.toFixed(2)}</strong></p>
          <p className="payment-demo-note">Demo payment only. No money or card details are collected.</p>
          <div className="modal-actions"><button className="cancel-button" onClick={() => setPaymentRequest(null)}>Cancel</button><button className="accept" onClick={confirmDemoPayment}>Confirm demo payment</button></div>
        </section>
      </div>}

      {formMode && <div className="modal-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget) setFormMode(null);
      }}>
        <section className="action-modal" role="dialog" aria-modal="true" aria-labelledby="listing-modal-title">
          <div className="modal-heading"><h2 id="listing-modal-title">Add {formMode === "product" ? "product" : "house"}</h2><button aria-label="Close form" onClick={() => setFormMode(null)}><X size={18} /></button></div>
          <form onSubmit={submitListing}>
            <label>{formMode === "product" ? "Product name" : "House name"}<input autoFocus required value={formName} onChange={(event) => setFormName(event.target.value)} placeholder={formMode === "product" ? "e.g. Cooking oil 2L" : "e.g. 2 Room Cottage"} /></label>
            {formMode === "product" ? <><label>Category<select value={formCategory} onChange={(event) => setFormCategory(event.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label>Business pickup address<input required value={formLocation} onChange={(event) => setFormLocation(event.target.value)} placeholder="Street, suburb and city" /></label></> : <><label>Location<input required value={formLocation} onChange={(event) => setFormLocation(event.target.value)} placeholder="e.g. Avondale, Harare" /></label><label>Booking deposit ($)<input type="number" min="0.01" step="0.01" required value={formDeposit} onChange={(event) => setFormDeposit(event.target.value)} placeholder="Enter the required deposit" /></label></>}
            <label>Price ($)<input type="number" min="0.01" step="0.01" required value={formPrice} onChange={(event) => setFormPrice(event.target.value)} /></label>
            <div className="modal-actions"><button type="button" className="cancel-button" onClick={() => setFormMode(null)}>Cancel</button><button type="submit" className="accept">Add listing</button></div>
          </form>
        </section>
      </div>}

      {selectedHouse && <div className="modal-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget) setSelectedHouse(null);
      }}>
        <section className="action-modal" role="dialog" aria-modal="true" aria-labelledby="house-modal-title">
          <div className="modal-heading"><h2 id="house-modal-title">{selectedHouse.title}</h2><button aria-label="Close house details" onClick={() => setSelectedHouse(null)}><X size={18} /></button></div>
          <p className="house-detail-location"><MapPin size={15} /> {selectedHouse.location}</p>
          <p>{selectedHouse.rooms} room{selectedHouse.rooms === 1 ? "" : "s"} · ${selectedHouse.price} per month · Deposit ${selectedHouse.deposit.toFixed(2)} · Rating {selectedHouse.rating || "New"}</p>
          <form onSubmit={submitHouseBooking}>
            <label>Your full name<input autoFocus autoComplete="name" required value={bookingName} onChange={(event) => setBookingName(event.target.value)} placeholder="e.g. Tatenda Moyo" /></label>
            <label>Phone number<input type="tel" autoComplete="tel" minLength={7} required value={bookingPhone} onChange={(event) => setBookingPhone(event.target.value)} placeholder="e.g. +263 77 123 4567" /></label>
            <label>Planned move-in date<input type="date" required value={moveInDate} onChange={(event) => setMoveInDate(event.target.value)} /></label>
            <div className="modal-actions"><button type="button" className="cancel-button" onClick={() => setSelectedHouse(null)}>Cancel</button><button type="submit" className="accept request-button">Book this house</button></div>
          </form>
        </section>
      </div>}
      <InstallAppButton />
    </main>
  );
}

/**
 * @typedef {"customer" | "landlord" | "driver" | "company"} DemoRole
 * @typedef {{ id: string, name: string, email: string, role: DemoRole }} DemoUser
 * @typedef {{ id: string, title: string, category: "house" | "room" | "stand", price: number, location: string, description: string, image: string, owner_id: string, landlord_name: string }} DemoListing
 * @typedef {{ id: string, listing_id: string, listing_title: string, customer_id: string, landlord_id: string, driver_id: string | null, company_id: string, status: "pending" | "confirmed" | "delivered", total: number, created_at: string }} DemoOrder
 */

/** @type {DemoUser[]} */
export const demoUsers = [
  { id: "user-customer", name: "Tariro Moyo", email: "customer@test.com", role: "customer" },
  { id: "user-landlord", name: "Rudo Muchengeti", email: "landlord@test.com", role: "landlord" },
  { id: "user-driver", name: "Tendai Ncube", email: "driver@test.com", role: "driver" },
  { id: "user-company", name: "SIA Market Company", email: "company@test.com", role: "company" },
];

/** @type {DemoListing[]} */
export const demoListings = [
  {
    id: "listing-house-1",
    title: "Bright 3-bedroom family home",
    category: "house",
    price: 850,
    location: "Borrowdale, Harare",
    description: "Sunny family home with a garden, secure parking, and a fitted kitchen.",
    image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85",
    owner_id: "user-landlord",
    landlord_name: "Rudo Muchengeti",
  },
  {
    id: "listing-house-2",
    title: "Modern townhouse near the CBD",
    category: "house",
    price: 720,
    location: "Hillside, Bulawayo",
    description: "A comfortable two-storey home close to schools, shops, and public transport.",
    image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85",
    owner_id: "user-landlord",
    landlord_name: "Rudo Muchengeti",
  },
  {
    id: "listing-house-3",
    title: "Quiet 4-bedroom home with garden",
    category: "house",
    price: 980,
    location: "Mount Pleasant, Harare",
    description: "Spacious living areas, a shaded veranda, and a private garden.",
    image: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85",
    owner_id: "user-landlord",
    landlord_name: "Rudo Muchengeti",
  },
  {
    id: "listing-room-1",
    title: "Furnished room in shared home",
    category: "room",
    price: 180,
    location: "Avondale, Harare",
    description: "A furnished room with shared kitchen access and reliable transport nearby.",
    image: "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=85",
    owner_id: "user-landlord",
    landlord_name: "Rudo Muchengeti",
  },
  {
    id: "listing-room-2",
    title: "Private room with ensuite bathroom",
    category: "room",
    price: 240,
    location: "Kumalo, Bulawayo",
    description: "Neat private room in a secure, well-kept property.",
    image: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=85",
    owner_id: "user-landlord",
    landlord_name: "Rudo Muchengeti",
  },
  {
    id: "listing-room-3",
    title: "Sunny student room near amenities",
    category: "room",
    price: 150,
    location: "Belvedere, Harare",
    description: "Affordable room with a desk, wardrobe, and shared outdoor space.",
    image: "https://images.unsplash.com/photo-1615874694520-474822394e73?auto=format&fit=crop&w=1200&q=85",
    owner_id: "user-landlord",
    landlord_name: "Rudo Muchengeti",
  },
  {
    id: "listing-stand-1",
    title: "Residential stand with road access",
    category: "stand",
    price: 18500,
    location: "Tynwald, Harare",
    description: "A well-positioned residential stand in a growing neighbourhood.",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85",
    owner_id: "user-landlord",
    landlord_name: "Rudo Muchengeti",
  },
  {
    id: "listing-stand-2",
    title: "Serviced stand in a quiet suburb",
    category: "stand",
    price: 14200,
    location: "Burnside, Bulawayo",
    description: "Level plot in a peaceful area with convenient access to local services.",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85&sat=-20",
    owner_id: "user-landlord",
    landlord_name: "Rudo Muchengeti",
  },
];

/** @type {DemoOrder[]} */
export const demoOrders = [
  { id: "order-1001", listing_id: "listing-house-1", listing_title: "Bright 3-bedroom family home", customer_id: "user-customer", landlord_id: "user-landlord", driver_id: "user-driver", company_id: "user-company", status: "confirmed", total: 850, created_at: "2026-11-18T10:00:00.000Z" },
  { id: "order-1002", listing_id: "listing-room-1", listing_title: "Furnished room in shared home", customer_id: "user-customer", landlord_id: "user-landlord", driver_id: null, company_id: "user-company", status: "pending", total: 180, created_at: "2026-11-20T08:30:00.000Z" },
  { id: "order-1003", listing_id: "listing-house-2", listing_title: "Modern townhouse near the CBD", customer_id: "user-customer", landlord_id: "user-landlord", driver_id: "user-driver", company_id: "user-company", status: "delivered", total: 720, created_at: "2026-11-15T12:15:00.000Z" },
  { id: "order-1004", listing_id: "listing-room-2", listing_title: "Private room with ensuite bathroom", customer_id: "user-customer", landlord_id: "user-landlord", driver_id: null, company_id: "user-company", status: "pending", total: 240, created_at: "2026-11-21T09:10:00.000Z" },
  { id: "order-1005", listing_id: "listing-house-3", listing_title: "Quiet 4-bedroom home with garden", customer_id: "user-customer", landlord_id: "user-landlord", driver_id: "user-driver", company_id: "user-company", status: "confirmed", total: 980, created_at: "2026-11-19T14:45:00.000Z" },
  { id: "order-1006", listing_id: "listing-stand-1", listing_title: "Residential stand with road access", customer_id: "user-customer", landlord_id: "user-landlord", driver_id: null, company_id: "user-company", status: "pending", total: 18500, created_at: "2026-11-22T11:00:00.000Z" },
  { id: "order-1007", listing_id: "listing-room-3", listing_title: "Sunny student room near amenities", customer_id: "user-customer", landlord_id: "user-landlord", driver_id: "user-driver", company_id: "user-company", status: "delivered", total: 150, created_at: "2026-11-17T16:20:00.000Z" },
  { id: "order-1008", listing_id: "listing-stand-2", listing_title: "Serviced stand in a quiet suburb", customer_id: "user-customer", landlord_id: "user-landlord", driver_id: null, company_id: "user-company", status: "pending", total: 14200, created_at: "2026-11-23T07:50:00.000Z" },
];

import { demoListings, demoOrders, demoUsers } from "@/data/mockData";

export type DemoUser = (typeof demoUsers)[number];
export type DemoListing = (typeof demoListings)[number];
export type DemoOrder = (typeof demoOrders)[number];
export type DemoRole = DemoUser["role"];

const USER_KEY = "sia_user";
const LISTINGS_KEY = "sia_listings";
const ORDERS_KEY = "sia_orders";

export const rolePaths: Record<DemoRole, string> = {
  customer: "/customer",
  landlord: "/landlord",
  driver: "/driver",
  company: "/company",
};

function isDemoRole(value: unknown): value is DemoRole {
  return value === "customer" || value === "landlord" || value === "driver" || value === "company";
}

export function getDemoUser(role: DemoRole): DemoUser {
  return demoUsers.find((user) => user.role === role) ?? demoUsers[0];
}

export function readCurrentUser(fallbackRole: DemoRole = "customer"): DemoUser {
  const savedUser = window.localStorage.getItem(USER_KEY);
  if (!savedUser) {
    return {
      id: `guest-${fallbackRole}`,
      name: "Guest",
      email: "",
      role: fallbackRole,
    };
  }

  try {
    const user: unknown = JSON.parse(savedUser);
    if (
      typeof user === "object"
      && user !== null
      && "id" in user
      && typeof user.id === "string"
      && "name" in user
      && typeof user.name === "string"
      && "email" in user
      && typeof user.email === "string"
      && "role" in user
      && isDemoRole(user.role)
    ) {
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      };
    }
  } catch {
    window.localStorage.removeItem(USER_KEY);
  }

  return {
    id: `guest-${fallbackRole}`,
    name: "Guest",
    email: "",
    role: fallbackRole,
  };
}

export function saveCurrentUser(user: DemoUser): void {
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearCurrentUser(): void {
  window.localStorage.removeItem(USER_KEY);
}

function readArray<T>(key: string, seed: T[]): T[] {
  const savedValue = window.localStorage.getItem(key);
  if (!savedValue) return seed.map((item) => ({ ...item }));

  try {
    const parsed: unknown = JSON.parse(savedValue);
    return Array.isArray(parsed) ? parsed as T[] : seed.map((item) => ({ ...item }));
  } catch {
    window.localStorage.removeItem(key);
    return seed.map((item) => ({ ...item }));
  }
}

export function readListings(): DemoListing[] {
  return readArray(LISTINGS_KEY, demoListings);
}

export function saveListings(listings: DemoListing[]): void {
  window.localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
}

export function readOrders(): DemoOrder[] {
  return readArray(ORDERS_KEY, demoOrders);
}

export function saveOrders(orders: DemoOrder[]): void {
  window.localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

export function createOrder(listing: DemoListing, user: DemoUser): DemoOrder {
  return {
    id: `order-${window.crypto.randomUUID()}`,
    listing_id: listing.id,
    listing_title: listing.title,
    customer_id: user.id,
    landlord_id: listing.owner_id,
    driver_id: null,
    company_id: getDemoUser("company").id,
    status: "pending",
    total: listing.price,
    created_at: new Date().toISOString(),
  };
}

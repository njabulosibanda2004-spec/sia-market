"use client";

import { useEffect, useState } from "react";
import {
  readCurrentUser,
  readListings,
  readOrders,
  saveListings,
  saveOrders,
  type DemoListing,
  type DemoOrder,
  type DemoRole,
  type DemoUser,
} from "./demo-store";

export function useDemoData(fallbackRole: DemoRole) {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [listings, setListings] = useState<DemoListing[]>([]);
  const [orders, setOrders] = useState<DemoOrder[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Load browser-only storage after hydration to keep server and client renders consistent.
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUser(readCurrentUser(fallbackRole));
      setListings(readListings());
      setOrders(readOrders());
    } catch {
      setError("Your browser could not access local storage. Enable it and reload SIA Market.");
    } finally {
      setReady(true);
    }
  }, [fallbackRole]);

  function updateListings(nextListings: DemoListing[]) {
    try {
      saveListings(nextListings);
      setListings(nextListings);
      setError("");
      return true;
    } catch {
      setError("Could not save your listing in this browser.");
      return false;
    }
  }

  function updateOrders(nextOrders: DemoOrder[]) {
    try {
      saveOrders(nextOrders);
      setOrders(nextOrders);
      setError("");
      return true;
    } catch {
      setError("Could not save this order in your browser.");
      return false;
    }
  }

  return { user, listings, orders, ready, error, setError, updateListings, updateOrders };
}

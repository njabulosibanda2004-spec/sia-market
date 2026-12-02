"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Dispatch, SetStateAction } from "react";

type SharedStateEntry = {
  value: unknown;
  subscribers: Set<() => void>;
};

declare global {
  interface Window {
    __siaMarketSharedState?: Map<string, SharedStateEntry>;
  }
}

function getSharedStateEntry<T>(key: string, initialValue: T): SharedStateEntry {
  const store = window.__siaMarketSharedState ?? new Map<string, SharedStateEntry>();
  window.__siaMarketSharedState = store;

  let entry = store.get(key);
  if (!entry) {
    entry = { value: initialValue, subscribers: new Set() };
    store.set(key, entry);
  }

  return entry;
}

function subscribeToSharedState<T>(
  key: string,
  initialValue: T,
  listener: () => void,
): () => void {
  const entry = getSharedStateEntry(key, initialValue);
  entry.subscribers.add(listener);
  return () => {
    entry.subscribers.delete(listener);
  };
}

export function useSharedState<T>(
  key: string,
  initialValue: T,
): [T, Dispatch<SetStateAction<T>>] {
  const subscribe = useCallback(
    (listener: () => void) => subscribeToSharedState(key, initialValue, listener),
    [initialValue, key],
  );
  const getSnapshot = useCallback(
    () => getSharedStateEntry(key, initialValue).value as T,
    [initialValue, key],
  );
  const value = useSyncExternalStore(subscribe, getSnapshot, () => initialValue);

  const setValue = useCallback<Dispatch<SetStateAction<T>>>(
    (nextValue) => {
      const entry = getSharedStateEntry(key, initialValue);
      const resolvedValue =
        typeof nextValue === "function"
          ? (nextValue as (previousValue: T) => T)(entry.value as T)
          : nextValue;

      entry.value = resolvedValue;
      entry.subscribers.forEach((listener) => listener());
    },
    [initialValue, key],
  );

  return [value, setValue];
}

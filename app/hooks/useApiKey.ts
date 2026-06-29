"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "anthropic_api_key";

/**
 * Bring-your-own-key store backed by localStorage.
 *
 * The key never leaves the visitor's browser except as the `x-anthropic-key`
 * header sent to our own API routes — we don't persist it server-side.
 * Reads go through `useSyncExternalStore` so the value stays in sync across
 * components (and browser tabs) without setState-in-effect.
 */

const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Pick up changes made in other tabs.
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getSnapshot(): string | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored && stored.length > 0 ? stored : null;
}

// Empty subscriber used only to flip `loaded` to true after hydration, so the
// UI never flashes the "no key" state on the server-rendered first paint.
const noopSubscribe = () => () => {};

export function useApiKey() {
  const key = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => null
  );
  const loaded = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  const save = useCallback((value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    localStorage.setItem(STORAGE_KEY, trimmed);
    notify();
  }, []);

  const clear = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    notify();
  }, []);

  return { key, hasKey: !!key, loaded, save, clear };
}

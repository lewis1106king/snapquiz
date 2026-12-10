"use client";

import { readHistory, type StoredAttempt } from "@/lib/storage";
import { useSyncExternalStore } from "react";

const empty = { items: [] as StoredAttempt[], now: 0 };
let snapshot = empty;
const listeners = new Set<() => void>();

function publish(next: { items: StoredAttempt[]; now: number }) {
  snapshot = next;
  for (const listener of listeners) listener();
}

export function refreshHistory() {
  if (typeof window === "undefined") return;
  publish({ items: readHistory(window.localStorage), now: Date.now() });
}

function getSnapshot() {
  if (snapshot === empty && typeof window !== "undefined") {
    snapshot = { items: readHistory(window.localStorage), now: Date.now() };
  }
  return snapshot;
}

export function useHistory() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot,
    () => empty,
  );
}

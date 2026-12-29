import { useSyncExternalStore } from 'react';

let currentUserId: number | string | null = null;
const listeners = new Set<() => void>();

export function setActiveAuthUserId(userId: number | string | null): void {
  if (currentUserId === userId) return;
  currentUserId = userId;
  listeners.forEach((listener) => listener());
}

export function getActiveAuthUserId(): number | string | null {
  return currentUserId;
}

export function subscribeActiveAuthUserId(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Subscribes cleanly to the active user ID without coupling callers to AuthProvider. */
export function useActiveAuthUserId(): number | string | null {
  return useSyncExternalStore(
    subscribeActiveAuthUserId,
    getActiveAuthUserId,
    getActiveAuthUserId,
  );
}

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Returns `false` during SSR and the first client render, then `true` once
 * hydration completes — without a setState-in-effect. Use to gate UI that
 * depends on persisted (localStorage-backed) Zustand state, which would
 * otherwise cause a hydration mismatch between server and client.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

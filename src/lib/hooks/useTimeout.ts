import { useEffect } from "react";
import { useLatestRef } from "./useLatestRef.ts";

/**
 * Schedules a one-shot timeout while `enabled` is true.
 * Cancels automatically when `enabled` turns false, `delayMs` changes, or on unmount.
 * Approved useEffect primitive (see eslint.config.js).
 */
export function useTimeout(enabled: boolean, callback: () => void, delayMs: number): void {
  const callbackRef = useLatestRef(callback);
  useEffect(() => {
    if (!enabled) return;
    if (delayMs <= 0) {
      callbackRef.current();
      return;
    }
    const id = window.setTimeout(() => callbackRef.current(), delayMs);
    return () => window.clearTimeout(id);
  }, [enabled, delayMs, callbackRef]);
}

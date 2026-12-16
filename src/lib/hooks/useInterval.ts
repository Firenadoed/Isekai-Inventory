import { useEffect } from "react";
import { useLatestRef } from "./useLatestRef.ts";

/**
 * While enabled, calls the latest callback every `ms` milliseconds.
 * Approved useEffect primitive (see eslint.config.js).
 */
export function useInterval(enabled: boolean, callback: () => void, ms: number): void {
  const callbackRef = useLatestRef(callback);
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => callbackRef.current(), ms);
    return () => clearInterval(id);
  }, [enabled, ms, callbackRef]);
}

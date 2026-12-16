import { useEffect } from "react";
import { useLatestRef } from "./useLatestRef.ts";

/**
 * While enabled, forwards document keydown events to the latest handler.
 * Approved useEffect primitive (see eslint.config.js).
 */
export function useDocumentKeydown(enabled: boolean, handler: (ev: KeyboardEvent) => void): void {
  const handlerRef = useLatestRef(handler);
  useEffect(() => {
    if (!enabled) return;
    const onKey = (ev: KeyboardEvent): void => handlerRef.current(ev);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [enabled, handlerRef]);
}

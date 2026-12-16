import { useEffect } from "react";
import { useLatestRef } from "./useLatestRef.ts";

/**
 * While enabled, forwards window pointermove/pointerup/pointercancel to the
 * latest callbacks. Approved useEffect primitive (see eslint.config.js).
 */
export function useWindowPointerTracking(
  enabled: boolean,
  onMove: (ev: PointerEvent) => void,
  onUp: (ev: PointerEvent) => void,
): void {
  const handlers = useLatestRef({ onMove, onUp });
  useEffect(() => {
    if (!enabled) return;
    const move = (ev: PointerEvent): void => handlers.current.onMove(ev);
    const up = (ev: PointerEvent): void => handlers.current.onUp(ev);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [enabled, handlers]);
}

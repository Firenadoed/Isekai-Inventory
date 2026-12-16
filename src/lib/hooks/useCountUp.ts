import { useEffect, useState } from "react";

/**
 * Smoothly counts an integer from 0 up to `target` over `durationMs` when `active` is true.
 * Respects `prefers-reduced-motion: reduce` by jumping directly to `target`.
 * Approved useEffect primitive (see eslint.config.js).
 */
export function useCountUp(active: boolean, target: number, durationMs = 650): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || durationMs <= 0 || target <= 0) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // Ease-out cubic for snappy reward count-up
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, target, durationMs]);

  return value;
}

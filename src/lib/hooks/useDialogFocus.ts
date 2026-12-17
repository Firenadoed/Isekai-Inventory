import { useEffect } from "react";
import type { RefObject } from "react";
import { useLatestRef } from "./useLatestRef.ts";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

/**
 * Manages modal dialog focus: focuses the dialog (or its first focusable
 * control) on mount, traps Tab/Shift+Tab inside the container, optionally
 * closes on Escape, and restores focus to the trigger on unmount.
 * Approved useEffect primitive (see eslint.config.js).
 */
export function useDialogFocus(
  containerRef: RefObject<HTMLElement | null>,
  onClose?: () => void,
): void {
  const closeRef = useLatestRef(onClose);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const prevFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const getFocusable = (): HTMLElement[] =>
      Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (node) => node.offsetParent !== null || node === document.activeElement,
      );

    if (!el.contains(document.activeElement)) {
      const first = getFocusable()[0];
      if (first) first.focus();
      else el.focus();
    }

    const onKeyDown = (ev: KeyboardEvent): void => {
      if (ev.key === "Escape" && closeRef.current) {
        ev.preventDefault();
        ev.stopPropagation();
        closeRef.current();
        return;
      }
      if (ev.key !== "Tab") return;
      const nodes = getFocusable();
      if (nodes.length === 0) {
        ev.preventDefault();
        el.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (ev.shiftKey) {
        if (document.activeElement === first || !el.contains(document.activeElement)) {
          ev.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !el.contains(document.activeElement)) {
        ev.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      if (prevFocused && prevFocused.isConnected) {
        prevFocused.focus();
      }
    };
  }, [containerRef, closeRef]);
}

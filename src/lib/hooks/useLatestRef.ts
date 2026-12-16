import { useRef } from "react";
import type { RefObject } from "react";

/** Ref that always holds the latest render's value (for use inside stable subscriptions). */
export function useLatestRef<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Keeps a stable ref pointing at the newest committed value.
 *
 * Frame callbacks are registered once and then invoked ~60 times a second, so
 * they must not be re-subscribed on every render just because a closure changed
 * identity. Reading through this ref gives a callback access to current props
 * without touching its subscription.
 *
 * The write happens in an effect rather than during render. A render can be
 * discarded before it commits, and writing then would leave the ref holding a
 * value the UI never showed — so the ref deliberately tracks committed renders
 * only. The cost is that a callback firing between commit and effect flush sees
 * the previous value for one frame, which no effect here is sensitive to.
 *
 * For a *callback* rather than a value, prefer React's `useEffectEvent`.
 */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);

  useEffect(() => {
    ref.current = value;
  }, [value]);

  return ref;
}

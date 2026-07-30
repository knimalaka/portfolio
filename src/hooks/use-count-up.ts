"use client";

import { useCallback, useRef, type RefObject } from "react";

import { useFrame, useLatest, useMotionPreference } from "@/lib/motion";

/** The design's `T = 900`. */
export const COUNT_UP_DURATION = 900;

export interface UseCountUpResult<T extends HTMLElement> {
  /** Attach to the element whose text content holds the running value. */
  ref: RefObject<T | null>;
  /** Begins the count. Calling again restarts it from zero. */
  start: () => void;
}

/**
 * Counts from zero to `target` on an ease-out-cubic curve, zero-padded.
 *
 * The value is written straight to the DOM from the shared frame loop, so a
 * three-figure counter does not cost ~54 React renders.
 */
export function useCountUp<T extends HTMLElement = HTMLElement>(
  target: number,
  pad = 2,
): UseCountUpResult<T> {
  const { calm } = useMotionPreference();
  const ref = useRef<T | null>(null);
  const targetRef = useLatest(target);
  const padRef = useLatest(pad);

  /** `null` while idle, the run's start timestamp while counting. */
  const startedAt = useRef<number | null>(null);

  useFrame((frame) => {
    const began = startedAt.current;
    if (began === null) return;

    const element = ref.current;
    if (!element) {
      startedAt.current = null;
      return;
    }

    const p = Math.min(1, (frame.time - began) / COUNT_UP_DURATION);
    const eased = 1 - Math.pow(1 - p, 3);
    element.textContent = String(
      Math.round(targetRef.current * eased),
    ).padStart(padRef.current, "0");

    if (p >= 1) startedAt.current = null;
  }, !calm);

  const start = useCallback(() => {
    if (calm) return;
    // `performance.now()` shares its time origin with the frame timestamp.
    startedAt.current = performance.now();
  }, [calm]);

  return { ref, start };
}

"use client";

import { useRef, type RefObject } from "react";

import { useFrame, useMotionPreference } from "@/lib/motion";

/** Degrees of skew per pixel-per-frame of smoothed scroll velocity. */
const SKEW_PER_VELOCITY = 0.05;

/** The design clamps the skew to ±4deg so a fast flick never shears the type. */
const SKEW_LIMIT = 4;

/**
 * Shears an element with the scroll, giving the type a sense of inertia.
 *
 * Attach the returned ref to the element and add `will-change-transform`; the
 * element must not carry any other transform, since this owns the property.
 */
export function useScrollSkew<
  T extends HTMLElement = HTMLElement,
>(): RefObject<T | null> {
  const { calm } = useMotionPreference();
  const ref = useRef<T | null>(null);
  const written = useRef<string | null>(null);

  useFrame((frame) => {
    const element = ref.current;
    if (!element) return;

    const skew = Math.max(
      -SKEW_LIMIT,
      Math.min(SKEW_LIMIT, frame.scrollVelocity * SKEW_PER_VELOCITY),
    );

    // The design rounds to two decimals; comparing the rounded string means a
    // resting page stops touching the style object entirely.
    const next = skew.toFixed(2);
    if (next === written.current) return;
    written.current = next;
    element.style.transform = `skewY(${next}deg)`;
  }, !calm);

  return ref;
}

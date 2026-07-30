"use client";

import { useEffect, useRef, type RefObject } from "react";

import { useFrame, useMotionPreference } from "@/lib/motion";

/**
 * Scroll velocity multiplies the base speed (design line 631). A fast flick
 * runs the belt at up to 3.6x, then it eases back as the velocity decays.
 */
const BOOST_PER_VELOCITY = 0.05;
const BOOST_LIMIT = 2.6;

/** Velocity shear, clamped to ±7deg so a flick never illegibly shears the type. */
const SKEW_PER_VELOCITY = 0.09;
const SKEW_LIMIT = 7;

export interface UseMarqueeOptions {
  /** -1 scrolls the belt right-to-left, 1 left-to-right. */
  direction: -1 | 1;
  /** Base pixels per frame, before the scroll-velocity boost. */
  speed: number;
}

function transformFor(x: number, skew: number): string {
  // The design rounds both components to two decimals (line 637).
  return `translate3d(${x.toFixed(2)}px,0,0) skewX(${skew.toFixed(2)}deg)`;
}

/**
 * Drives an infinitely wrapping marquee track.
 *
 * The returned ref must be attached to a `w-max` track that renders its content
 * **twice**: the wrap distance is `scrollWidth / 2`, so once the belt has
 * travelled one copy's width it can jump back by exactly that width and the
 * seam is invisible (design lines 527, 533).
 *
 * Under reduced motion nothing is measured and nothing is written — the track
 * simply sits at its untransformed position.
 */
export function useMarquee<T extends HTMLElement = HTMLElement>({
  direction,
  speed,
}: UseMarqueeOptions): RefObject<T | null> {
  const { calm } = useMotionPreference();
  const ref = useRef<T | null>(null);

  /** Live horizontal offset in px. Owned by the frame callback. */
  const offset = useRef(0);
  /** One copy's width; 1 rather than 0 so the wrap maths can never divide badly. */
  const width = useRef(1);

  useEffect(() => {
    if (calm) return;
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      width.current = element.scrollWidth / 2 || 1;
      // A belt travelling left-to-right starts one copy behind, so the leading
      // edge enters from off-screen instead of appearing mid-band (line 533).
      offset.current = direction > 0 ? -width.current : 0;
      // The design leaves the first paint untransformed and lets the loop catch
      // up; writing it here means a resize never shows a stale position.
      element.style.transform = transformFor(offset.current, 0);
    };

    measure();
    window.addEventListener("resize", measure, { passive: true });

    // Anton loads after first paint and is much wider than the fallback, so the
    // pre-font measurement would wrap the belt far too early (design line 311).
    let stale = false;
    void document.fonts.ready.then(() => {
      if (!stale) measure();
    });

    return () => {
      stale = true;
      window.removeEventListener("resize", measure);
    };
  }, [calm, direction]);

  useFrame((frame) => {
    const element = ref.current;
    if (!element) return;

    const boost = Math.min(
      Math.abs(frame.scrollVelocity) * BOOST_PER_VELOCITY,
      BOOST_LIMIT,
    );
    const skew = Math.max(
      -SKEW_LIMIT,
      Math.min(SKEW_LIMIT, frame.scrollVelocity * SKEW_PER_VELOCITY),
    );

    let x = offset.current + direction * speed * (1 + boost);
    if (x <= -width.current) x += width.current;
    if (x > 0) x -= width.current;
    offset.current = x;

    element.style.transform = transformFor(x, skew);
  }, !calm);

  return ref;
}

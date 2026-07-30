"use client";

import { useCallback, useMemo, useRef } from "react";

import { useFrame, useMotionPreference } from "@/lib/motion";

/**
 * Design lines 623-624: the smoothed offset chases the raw normalised pointer
 * position at 6% a frame, which is slow enough that the headline keeps drifting
 * for a beat after the pointer stops.
 */
const SMOOTHING = 0.06;

/**
 * Design line 627. The drift is deliberately asymmetric — nearly three times
 * further across than down — so the type reads as sliding on a plane rather
 * than floating loose.
 */
const DRIFT_X_PX = 44;
const DRIFT_Y_PX = 16;

/** Attach to the element that should drift. */
export type ParallaxRef = (element: HTMLElement | null) => void;

export interface PointerParallaxHandle {
  /**
   * A ref for one element drifting at `depth` (the hero's three headline lines
   * use 0.5 / 1.1 / 1.8). The returned callback is stable for a given depth, so
   * it is safe to call during render — React never sees a new ref identity and
   * so never detaches the element mid-entrance.
   *
   * Depth doubles as the registry key, so two elements must not share one: the
   * second would displace the first. In practice each line has its own depth,
   * which is what makes the effect read as depth at all.
   */
  register: (depth: number) => ParallaxRef;
}

/**
 * Drifts a set of elements with the pointer, each by its own depth.
 *
 * One hook instance drives every registered element from a single smoothed
 * offset, matching the design's single `px`/`py` pair shared by all
 * `[data-para]` nodes — separate springs per line would visibly desynchronise.
 *
 * The hook owns `transform` on each registered element, so nothing else may
 * write it; give those elements `will-change-transform`. Without a fine pointer
 * or under reduced motion no frame work is done and no transform is written, so
 * the elements simply sit where the layout put them.
 */
export function usePointerParallax(): PointerParallaxHandle {
  const { calm, finePointer } = useMotionPreference();

  /**
   * Both registries start empty and are built on first use inside a callback
   * rather than being handed to `useRef` as initial values. A value passed into
   * a hook is treated as frozen, which would make writing to an element reached
   * through the registry an immutability violation.
   */
  const targets = useRef<Map<number, HTMLElement> | null>(null);
  const refs = useRef<Map<number, ParallaxRef> | null>(null);
  const offset = useRef({ x: 0, y: 0 });

  const register = useCallback((depth: number): ParallaxRef => {
    const cache = (refs.current ??= new Map<number, ParallaxRef>());
    const cached = cache.get(depth);
    if (cached) return cached;

    const ref: ParallaxRef = (element) => {
      const registry = (targets.current ??= new Map<number, HTMLElement>());
      if (element) registry.set(depth, element);
      else registry.delete(depth);
    };

    cache.set(depth, ref);
    return ref;
  }, []);

  useFrame((frame) => {
    const registry = targets.current;
    if (!registry) return;

    const { viewportWidth, viewportHeight } = frame;
    if (viewportWidth === 0 || viewportHeight === 0) return;

    const smoothed = offset.current;
    smoothed.x += (frame.pointerX / viewportWidth - 0.5 - smoothed.x) * SMOOTHING;
    smoothed.y += (frame.pointerY / viewportHeight - 0.5 - smoothed.y) * SMOOTHING;

    for (const [depth, element] of registry) {
      const x = (smoothed.x * depth * DRIFT_X_PX).toFixed(2);
      const y = (smoothed.y * depth * DRIFT_Y_PX).toFixed(2);
      element.style.transform = `translate3d(${x}px,${y}px,0)`;
    }
  }, !calm && finePointer);

  return useMemo<PointerParallaxHandle>(() => ({ register }), [register]);
}

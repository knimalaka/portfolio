"use client";

import { useCallback, useEffect, useMemo, useRef, type RefObject } from "react";

import { useLatest } from "@/lib/motion";

/**
 * Retina caps at 2. Past that the extra fill cost buys nothing a viewer can
 * see, and the hero grid covers the whole fold.
 */
const MAX_DPR = 2;

export interface SurfaceSize {
  /** CSS pixels. */
  width: number;
  height: number;
  dpr: number;
}

/** A context whose transform is already scaled, plus the size to draw within. */
export interface SurfaceTarget extends SurfaceSize {
  ctx: CanvasRenderingContext2D;
}

export interface CanvasSurfaceOptions {
  /**
   * Fixed CSS size. Pass both to pin the surface (the hover preview panel is
   * always 340x240); omit both for fluid mode, where the canvas is measured
   * from its own box and follows its parent.
   */
  width?: number;
  height?: number;
  /** When false, nothing is measured or observed. */
  enabled?: boolean;
  /**
   * Called after every re-measure, including the first. Resizing a canvas
   * resets its backing store, so anything cached against the old size (a point
   * lattice, a painted still frame) must be rebuilt here.
   */
  onResize?: (size: SurfaceSize) => void;
}

export interface CanvasSurface {
  ref: RefObject<HTMLCanvasElement | null>;
  /**
   * The drawing target for this frame, or null while the canvas is unmounted or
   * has no measured size yet.
   */
  getContext: () => SurfaceTarget | null;
  /** Re-reads the box and resizes the backing store. */
  measure: () => void;
  /** False once the canvas has scrolled out of view. */
  isVisible: () => boolean;
}

/**
 * Owns a canvas element's size and context so renderers can work purely in CSS
 * pixels, and reports whether it is worth drawing at all.
 *
 * All bookkeeping lives in refs: resizing and visibility never re-render the
 * component that owns the canvas.
 */
export function useCanvasSurface(options: CanvasSurfaceOptions = {}): CanvasSurface {
  const { width, height, enabled = true, onResize } = options;

  const ref = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const sizeRef = useRef<SurfaceSize>({ width: 0, height: 0, dpr: 1 });
  // Matches the design's `heroVis = true` seed: assume visible until the
  // observer says otherwise, so the first frames are not dropped.
  const visibleRef = useRef(true);
  const resizeCallback = useLatest(onResize);

  const measure = useCallback(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const cssWidth = width ?? canvas.clientWidth;
    const cssHeight = height ?? canvas.clientHeight;
    // Rounded because the width/height attributes are integers: comparing a
    // fractional target against the stored integer would never match, and the
    // reassignment below would clear the canvas on every measure.
    const backingWidth = Math.max(1, Math.round(cssWidth * dpr));
    const backingHeight = Math.max(1, Math.round(cssHeight * dpr));

    if (canvas.width !== backingWidth) canvas.width = backingWidth;
    if (canvas.height !== backingHeight) canvas.height = backingHeight;

    sizeRef.current = { width: cssWidth, height: cssHeight, dpr };
    resizeCallback.current?.(sizeRef.current);
  }, [width, height, resizeCallback]);

  const getContext = useCallback((): SurfaceTarget | null => {
    const canvas = ref.current;
    if (!canvas) return null;

    let ctx = ctxRef.current;
    if (!ctx) {
      ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctxRef.current = ctx;
    }

    const size = sizeRef.current;
    if (size.width === 0 || size.height === 0) return null;

    // Restated every frame, as the design does: a backing-store resize drops
    // the transform, and this keeps all scene maths in CSS pixels.
    ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    return { ctx, ...size };
  }, []);

  const isVisible = useCallback(() => visibleRef.current, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!enabled || !canvas) return;

    // Measured up front so the very first frame already has a size; the
    // observer's own initial callback only arrives on the next task.
    measure();

    const resizeObserver = new ResizeObserver(() => measure());
    resizeObserver.observe(canvas);

    const visibility = new IntersectionObserver((entries) => {
      for (const entry of entries) visibleRef.current = entry.isIntersecting;
    });
    visibility.observe(canvas);

    return () => {
      resizeObserver.disconnect();
      visibility.disconnect();
    };
  }, [enabled, measure]);

  return useMemo<CanvasSurface>(
    () => ({ ref, getContext, measure, isVisible }),
    [getContext, measure, isVisible],
  );
}

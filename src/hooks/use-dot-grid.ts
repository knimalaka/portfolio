"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

import { createGridPoints, drawDotGrid, type GridPoint } from "@/lib/canvas/dot-grid";
import { useFrame, useLatest, useMotionPreference } from "@/lib/motion";
import {
  useCanvasSurface,
  type CanvasSurface,
  type SurfaceSize,
} from "./use-canvas-surface";

/**
 * Drives the hero's dot grid on a canvas that fills its parent.
 *
 * Under reduced motion the grid is still drawn — once, in its resting state —
 * rather than left blank, matching the design's `drawGrid(0, true)`.
 *
 * Returns the canvas ref directly. A ref reached through a property is not
 * recognised as one, so `ref={handle.ref}` reads as accessing a ref during
 * render.
 */
export function useDotGrid(): RefObject<HTMLCanvasElement | null> {
  const { calm } = useMotionPreference();
  const calmRef = useLatest(calm);

  const points = useRef<readonly GridPoint[]>([]);
  // The resize handler has to reach the surface that owns it, so it goes
  // through a ref rather than a closure over a value that does not exist yet.
  const surfaceRef = useRef<CanvasSurface | null>(null);

  const paintSettled = useCallback(() => {
    const target = surfaceRef.current?.getContext();
    if (!target) return;
    drawDotGrid({
      ctx: target.ctx,
      points: points.current,
      width: target.width,
      height: target.height,
      time: 0,
      pointerX: 0,
      pointerY: 0,
      settled: true,
    });
  }, []);

  const handleResize = useCallback(
    (size: SurfaceSize) => {
      points.current = createGridPoints(size.width, size.height);
      // The resize just cleared the canvas, and in calm mode no frame loop is
      // running to put the grid back.
      if (calmRef.current) paintSettled();
    },
    [calmRef, paintSettled],
  );

  const surface = useCanvasSurface({ onResize: handleResize });

  // Registered before the calm effect below so that one already has a surface
  // to paint through.
  useEffect(() => {
    surfaceRef.current = surface;
  }, [surface]);

  useEffect(() => {
    if (!calm) return;
    paintSettled();
  }, [calm, paintSettled]);

  useFrame((frame) => {
    if (!surface.isVisible()) return;
    const target = surface.getContext();
    const canvas = surface.ref.current;
    if (!target || !canvas) return;

    // The pointer arrives in viewport coordinates and the hero canvas scrolls,
    // so its box is re-read every frame as the design does. The visibility gate
    // above keeps this from measuring an off-screen element.
    const box = canvas.getBoundingClientRect();

    drawDotGrid({
      ctx: target.ctx,
      points: points.current,
      width: target.width,
      height: target.height,
      time: frame.time,
      pointerX: frame.pointerX - box.left,
      pointerY: frame.pointerY - box.top,
    });
  }, !calm);

  return surface.ref;
}

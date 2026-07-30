"use client";

import { useEffect, useRef, type RefObject } from "react";

import { getSceneFactory } from "@/lib/canvas/scenes";
import type { Scene } from "@/lib/canvas/types";
import { useFrame, useMotionPreference } from "@/lib/motion";

import { useCanvasSurface } from "./use-canvas-surface";

/** The preview panel is a fixed box, so the canvas never needs measuring. */
export const PREVIEW_WIDTH = 340;
export const PREVIEW_HEIGHT = 240;

/**
 * Paints the hover preview panel's canvas for the given scene key.
 *
 * Only the canvas: where the panel sits, and how opaque it is, belongs to the
 * caller. `null` means idle — nothing is drawn and the frame subscription is
 * dropped. A scene is rebuilt whenever the key changes, so the telemetry log
 * starts empty on every hover.
 *
 * Returns the canvas ref directly rather than wrapped in a handle object: a ref
 * reached through a property is not recognised as one, and passing it to
 * `ref={...}` then reads as accessing a ref during render.
 */
export function usePreviewScene(
  kind: string | null,
): RefObject<HTMLCanvasElement | null> {
  const { calm, finePointer } = useMotionPreference();
  // A hover preview has no meaning without a pointer, and it is exactly the
  // kind of ornament reduced motion asks us to drop.
  const enabled = !calm && finePointer;

  const surface = useCanvasSurface({
    width: PREVIEW_WIDTH,
    height: PREVIEW_HEIGHT,
    enabled,
  });

  const scene = useRef<Scene | null>(null);

  useEffect(() => {
    if (!enabled) {
      scene.current = null;
      return;
    }

    const factory = getSceneFactory(kind);
    scene.current = factory ? factory() : null;

    return () => {
      scene.current = null;
    };
  }, [kind, enabled]);

  useFrame(
    (frame) => {
      const active = scene.current;
      if (!active || !surface.isVisible()) return;

      const target = surface.getContext();
      if (!target) return;

      active.draw({
        ctx: target.ctx,
        width: target.width,
        height: target.height,
        time: frame.time,
        pointerX: frame.pointerX,
        viewportWidth: frame.viewportWidth,
      });
    },
    enabled && kind !== null,
  );

  return surface.ref;
}

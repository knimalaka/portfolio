"use client";

import { useRef, type RefObject } from "react";

import { useFrame, useMotionPreference } from "@/lib/motion";

/** The pointer only attracts within 130px of the element's centre. */
const RADIUS = 130;

/** Inside the radius the element aims a third of the way to the pointer. */
const PULL = 0.34;

/**
 * The furthest the element may stray from rest on either axis. Neighbouring
 * pills sit 12px apart and can lean towards each other at the same time, so
 * anything under half that gap guarantees they never touch.
 */
const MAX_OFFSET = 5;

/** Critically-ish damped spring: 0.13 towards the target, 0.78 of the velocity kept. */
const STIFFNESS = 0.13;
const DAMPING = 0.78;

/**
 * Below half a tenth of a pixel the element is treated as at rest and the style
 * object is left alone; `SETTLE` keeps one final write so it lands exactly on
 * the origin rather than a fraction off it (design lines 665-667).
 */
const REST_EPSILON = 0.05;
const SETTLE_EPSILON = 0.1;

const clampOffset = (value: number) =>
  Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, value));

/**
 * Pulls an element towards a nearby pointer with a springy follow.
 *
 * The bounding box is re-read every frame *after* the transform has been
 * applied, exactly as the design does: the centre therefore moves with the
 * element, which is what gives the pill its slightly reluctant, self-damping
 * feel rather than a rigid offset.
 *
 * Skipped entirely without a fine pointer or under reduced motion — there is
 * nothing to attract to, so no frame work is done and no transform is written.
 */
export function useMagnetic<
  T extends HTMLElement = HTMLElement,
>(): RefObject<T | null> {
  const { calm, finePointer } = useMotionPreference();
  const ref = useRef<T | null>(null);

  const offset = useRef({ x: 0, y: 0 });
  const velocity = useRef({ x: 0, y: 0 });
  const moving = useRef(false);

  useFrame((frame) => {
    const element = ref.current;
    if (!element) return;

    const box = element.getBoundingClientRect();
    const dx = frame.pointerX - (box.left + box.width / 2);
    const dy = frame.pointerY - (box.top + box.height / 2);
    const near = Math.hypot(dx, dy) < RADIUS;

    const targetX = near ? clampOffset(dx * PULL) : 0;
    const targetY = near ? clampOffset(dy * PULL) : 0;

    const v = velocity.current;
    const o = offset.current;
    v.x += (targetX - o.x) * STIFFNESS;
    v.y += (targetY - o.y) * STIFFNESS;
    v.x *= DAMPING;
    v.y *= DAMPING;
    // Clamped again here: the spring overshoots its target.
    o.x = clampOffset(o.x + v.x);
    o.y = clampOffset(o.y + v.y);

    if (
      Math.abs(o.x) > REST_EPSILON ||
      Math.abs(o.y) > REST_EPSILON ||
      moving.current
    ) {
      element.style.transform = `translate3d(${o.x.toFixed(2)}px,${o.y.toFixed(2)}px,0)`;
      moving.current = Math.abs(o.x) + Math.abs(o.y) > SETTLE_EPSILON;
    }
  }, !calm && finePointer);

  return ref;
}

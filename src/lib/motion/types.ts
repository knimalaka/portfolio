/**
 * Types for the shared motion runtime.
 *
 * The whole page animates from a single `requestAnimationFrame` loop rather
 * than one loop per component. `FrameState` is the snapshot that loop hands
 * to every subscriber.
 */

export interface FrameState {
  /** High-resolution `requestAnimationFrame` timestamp, in milliseconds. */
  time: number;
  /**
   * Milliseconds since the previous frame, clamped so that a backgrounded tab
   * cannot resume with a single enormous step.
   */
  delta: number;
  /** `window.scrollY` sampled at the top of the frame. */
  scrollY: number;
  /**
   * Exponentially smoothed scroll delta in pixels per frame, signed:
   * positive scrolling down, negative up. Drives the marquee boost, the
   * velocity skew and the hero star's spin.
   */
  scrollVelocity: number;
  /** Pointer position in viewport coordinates. */
  pointerX: number;
  pointerY: number;
  /**
   * False until a non-touch pointer has moved at least once, so the bespoke
   * cursor never flashes at the origin before the pointer is located.
   */
  pointerActive: boolean;
  viewportWidth: number;
  viewportHeight: number;
}

/**
 * Called once per frame with the live state object.
 *
 * The same object is reused every frame — read from it, never retain it.
 * Callbacks run inside the animation frame, so they may write to the DOM but
 * must not call React state setters at frame rate.
 */
export type FrameCallback = (frame: Readonly<FrameState>) => void;

/** The bespoke cursor's shapes. */
export type CursorState = "default" | "link" | "view" | "arrow";

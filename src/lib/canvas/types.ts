/**
 * The contract between the React hooks and the 2D renderers.
 *
 * Everything under `lib/canvas` is framework-free: plain functions handed a
 * context object. The hooks in `src/hooks` own the DOM, the sizing and the
 * frame subscription; the renderers only paint.
 */

/** Everything a scene is allowed to know about the moment it is painting. */
export interface SceneFrame {
  ctx: CanvasRenderingContext2D;
  /** Canvas size in CSS pixels — the context transform absorbs the DPR. */
  width: number;
  height: number;
  /** `requestAnimationFrame` timestamp, in milliseconds. */
  time: number;
  /** Pointer position in viewport coordinates. */
  pointerX: number;
  viewportWidth: number;
}

export interface Scene {
  draw(frame: SceneFrame): void;
}

/**
 * Scenes are built by a factory rather than exported as singletons because a
 * scene may carry mutable state across frames (the telemetry scene keeps a log
 * buffer). A fresh instance per activation means that state starts clean.
 */
export type SceneFactory = () => Scene;

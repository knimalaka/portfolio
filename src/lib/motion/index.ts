/**
 * The shared motion runtime.
 *
 * Import from here rather than from the individual modules so the surface the
 * components depend on stays small and explicit.
 */

export { MotionProvider, useMotionPreference } from "./motion-provider";
export type { MotionPreference } from "./motion-provider";

export { FrameProvider, useFrame, useFrameState } from "./frame-provider";

export { RevealSection, useRevealed } from "./reveal-provider";

export { StageProvider, useStage } from "./stage-provider";
export type { StageValue } from "./stage-provider";

export { CursorProvider, useCursor } from "./cursor-provider";
export type { CursorValue, PreviewTarget } from "./cursor-provider";

export { useLatest } from "./use-latest";

export type { CursorState, FrameCallback, FrameState } from "./types";

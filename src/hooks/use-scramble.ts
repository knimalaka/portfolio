"use client";

import { useCallback, useRef, type RefObject } from "react";

import { useFrame, useLatest, useMotionPreference } from "@/lib/motion";

/**
 * The glyph pool, lifted verbatim from the design (`'#/\\<>*+=_—'`). Order is
 * irrelevant — only the set and its length matter to the random pick.
 */
const GLYPHS = "#/\\<>*+=_—";

/** Default run length: the design's `dur = dur || 620`. */
export const SCRAMBLE_DURATION = 620;

/** The shorter run the design uses when re-scrambling on hover. */
export const SCRAMBLE_HOVER_DURATION = 420;

export interface UseScrambleResult<T extends HTMLElement> {
  /** Attach to the element whose text content is rewritten each frame. */
  ref: RefObject<T | null>;
  /**
   * Begins a run, optionally overriding the duration. A run already in flight
   * is left to finish rather than restarted.
   */
  start: (duration?: number) => void;
}

/**
 * Resolves text out of a pool of noise glyphs, one character at a time.
 *
 * The element's text content is rewritten imperatively from the shared frame
 * loop; React never re-renders during a run.
 */
export function useScramble<T extends HTMLElement = HTMLElement>(
  text: string,
  duration: number = SCRAMBLE_DURATION,
): UseScrambleResult<T> {
  const { calm } = useMotionPreference();
  const ref = useRef<T | null>(null);
  const textRef = useLatest(text);
  const durationRef = useLatest(duration);

  /**
   * `null` while idle, the run's start timestamp while in flight. Doubles as
   * the design's `_scrOn` latch — the re-entrancy guard is what keeps a
   * repeatedly hovered link from stuttering back to full noise.
   */
  const startedAt = useRef<number | null>(null);
  const runDuration = useRef(duration);

  useFrame((frame) => {
    const began = startedAt.current;
    // Idle frames cost one ref read. The subscription cannot be toggled per
    // run: ending a run happens inside this callback, where a state setter is
    // forbidden.
    if (began === null) return;

    const element = ref.current;
    if (!element) {
      startedAt.current = null;
      return;
    }

    const original = textRef.current;
    const p = Math.min(1, (frame.time - began) / runDuration.current);
    const settled = Math.floor(p * original.length);

    let out = original.slice(0, settled);
    for (let i = settled; i < original.length; i++) {
      // A space stays a space, so the word shape stays readable under noise.
      out +=
        original[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    element.textContent = out;

    // p === 1 emitted the whole string, so the finished state is already up.
    if (p >= 1) startedAt.current = null;
  }, !calm);

  const start = useCallback(
    (override?: number) => {
      if (calm || startedAt.current !== null) return;
      runDuration.current = override ?? durationRef.current;
      // `performance.now()` shares its time origin with the frame timestamp.
      startedAt.current = performance.now();
    },
    [calm, durationRef],
  );

  return { ref, start };
}

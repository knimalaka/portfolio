"use client";

import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

import type { FrameCallback, FrameState } from "./types";

/** Matches the source design's `svel += (raw - svel) * 0.12` smoothing. */
const SCROLL_SMOOTHING = 0.12;

/** Roughly four frames at 60Hz — enough to absorb a hitch, not a tab switch. */
const MAX_DELTA_MS = 64;

interface FrameApi {
  /** Registers a per-frame callback. Returns an unsubscribe function. */
  subscribe: (callback: FrameCallback) => () => void;
  /**
   * Reads the live frame state outside the loop, e.g. from an event handler.
   * Never call this during render — it is mutable and would tear.
   */
  getFrame: () => Readonly<FrameState>;
}

const FrameContext = createContext<FrameApi | null>(null);

function createFrameState(): FrameState {
  return {
    time: 0,
    delta: 1000 / 60,
    scrollY: 0,
    scrollVelocity: 0,
    pointerX: 0,
    pointerY: 0,
    pointerActive: false,
    viewportWidth: 0,
    viewportHeight: 0,
  };
}

/**
 * Owns the page's only animation frame loop.
 *
 * Every scroll- or pointer-driven effect subscribes here instead of starting
 * its own loop, which keeps the whole page to one layout read per frame and
 * one predictable execution order.
 */
export function FrameProvider({ children }: { children: ReactNode }) {
  const subscribers = useRef<Set<FrameCallback>>(new Set());
  const frame = useRef<FrameState>(createFrameState());

  const api = useMemo<FrameApi>(
    () => ({
      subscribe(callback) {
        subscribers.current.add(callback);
        return () => {
          subscribers.current.delete(callback);
        };
      },
      getFrame: () => frame.current,
    }),
    [],
  );

  useEffect(() => {
    const state = frame.current;
    const active = subscribers.current;

    // Seed from the real viewport before the first frame so subscribers never
    // see a zeroed state.
    state.viewportWidth = window.innerWidth;
    state.viewportHeight = window.innerHeight;
    state.scrollY = window.scrollY;
    state.pointerX = window.innerWidth / 2;
    state.pointerY = window.innerHeight / 2;

    let handle = 0;
    let lastTime = 0;
    let lastScrollY = window.scrollY;

    const onPointerMove = (event: PointerEvent) => {
      // A finger is not a cursor: touch drags must not move the bespoke
      // cursor or the pointer parallax.
      if (event.pointerType === "touch") return;
      state.pointerX = event.clientX;
      state.pointerY = event.clientY;
      state.pointerActive = true;
    };

    const onResize = () => {
      state.viewportWidth = window.innerWidth;
      state.viewportHeight = window.innerHeight;
    };

    const tick = (time: number) => {
      handle = requestAnimationFrame(tick);

      state.delta = lastTime === 0 ? 1000 / 60 : Math.min(time - lastTime, MAX_DELTA_MS);
      lastTime = time;
      state.time = time;

      const scrollY = window.scrollY;
      const rawVelocity = scrollY - lastScrollY;
      lastScrollY = scrollY;
      state.scrollY = scrollY;
      state.scrollVelocity += (rawVelocity - state.scrollVelocity) * SCROLL_SMOOTHING;

      // Deleting during iteration is safe on a Set, so a subscriber may
      // unsubscribe itself from inside its own callback.
      for (const callback of active) callback(state);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    handle = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(handle);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <FrameContext.Provider value={api}>{children}</FrameContext.Provider>;
}

function useFrameApi(): FrameApi {
  const api = useContext(FrameContext);
  if (!api) {
    throw new Error("Frame hooks must be used inside <FrameProvider>.");
  }
  return api;
}

/**
 * Runs `callback` once per animation frame.
 *
 * The callback may change identity freely between renders without
 * re-subscribing. Pass `enabled: false` — typically `!calm` or `finePointer` —
 * to opt out entirely rather than subscribing and returning early.
 */
export function useFrame(callback: FrameCallback, enabled = true): void {
  const api = useFrameApi();

  // An Effect Event: stable identity, but always calls the newest callback. That
  // is exactly the contract a once-registered, 60-times-a-second subscriber
  // needs, and it keeps `callback` out of the effect's dependencies.
  const run = useEffectEvent(callback);

  useEffect(() => {
    if (!enabled) return;
    return api.subscribe((frame) => run(frame));
  }, [api, enabled]);
}

/**
 * Returns a getter for the live frame state, for use in event handlers where
 * the current pointer position or scroll offset is needed on demand.
 */
export function useFrameState(): () => Readonly<FrameState> {
  return useFrameApi().getFrame;
}

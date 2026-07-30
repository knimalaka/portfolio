"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export interface MotionPreference {
  /**
   * True when elaborate motion should be skipped outright.
   *
   * `globals.css` already neutralises CSS animation for these users; this flag
   * exists so components can avoid *computing* the motion at all — no canvas
   * loops, no per-character splitting, no scramble timers.
   */
  calm: boolean;
  /**
   * True when the primary input is a real pointer. Gates everything that has
   * no meaning without one: the bespoke cursor, magnetic buttons, the hover
   * preview panel, pointer parallax.
   */
  finePointer: boolean;
}

const MotionContext = createContext<MotionPreference | null>(null);

/**
 * Subscribes to a media query.
 *
 * `serverSnapshot` is what the server renders. `calm` deliberately starts
 * `false`: reduced-motion users are already protected by the CSS media query,
 * whereas defaulting to `true` would render the entrance states as
 * already-finished and then re-run them once the client corrected itself.
 */
function useMediaQuery(query: string, serverSnapshot: boolean): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverSnapshot,
  );
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const calm = useMediaQuery("(prefers-reduced-motion: reduce)", false);
  const finePointer = useMediaQuery("(pointer: fine)", false);

  const value = useMemo<MotionPreference>(
    () => ({ calm, finePointer }),
    [calm, finePointer],
  );

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}

export function useMotionPreference(): MotionPreference {
  const value = useContext(MotionContext);
  if (!value) {
    throw new Error("useMotionPreference must be used inside <MotionProvider>.");
  }
  return value;
}

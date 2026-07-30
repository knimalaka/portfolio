"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useMotionPreference } from "./motion-provider";

export interface StageValue {
  /**
   * False while the preloader still covers the viewport. The navigation, the
   * hero headline and the hero canvas all hold their entrance until this
   * turns true.
   */
  hasEntered: boolean;
  /**
   * True when the entrance should be applied with no transition at all —
   * reduced-motion users land on the finished page rather than watching it
   * assemble.
   */
  isInstant: boolean;
  /** Called by the preloader once its wipe finishes. */
  onEntered: () => void;
}

const StageContext = createContext<StageValue | null>(null);

/**
 * Coordinates the page entrance.
 *
 * Sequencing lives here rather than inside the preloader so that the hero and
 * the navigation depend on a piece of state, not on the preloader's internals.
 */
export function StageProvider({ children }: { children: ReactNode }) {
  const { calm } = useMotionPreference();
  const [entered, setEntered] = useState(false);

  const onEntered = useCallback(() => setEntered(true), []);

  const value = useMemo<StageValue>(
    () => ({
      // Reduced motion skips the preloader, so the page is already "entered".
      hasEntered: calm || entered,
      isInstant: calm,
      onEntered,
    }),
    [calm, entered, onEntered],
  );

  return <StageContext.Provider value={value}>{children}</StageContext.Provider>;
}

export function useStage(): StageValue {
  const value = useContext(StageContext);
  if (!value) {
    throw new Error("useStage must be used inside <StageProvider>.");
  }
  return value;
}

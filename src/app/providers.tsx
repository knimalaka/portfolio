"use client";

import type { ReactNode } from "react";

import {
  CursorProvider,
  FrameProvider,
  MotionProvider,
  StageProvider,
} from "@/lib/motion";

/**
 * Client-side runtime for the whole page.
 *
 * Nesting order matters: motion preferences are read by both the stage and the
 * cursor, so they resolve first; the frame loop sits above the consumers that
 * subscribe to it.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionProvider>
      <FrameProvider>
        <StageProvider>
          <CursorProvider>{children}</CursorProvider>
        </StageProvider>
      </FrameProvider>
    </MotionProvider>
  );
}

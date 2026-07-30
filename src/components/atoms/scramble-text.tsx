"use client";

import { useEffect } from "react";

import {
  SCRAMBLE_DURATION,
  SCRAMBLE_HOVER_DURATION,
  useScramble,
} from "@/hooks/use-scramble";
import { useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

type ScrambleTag = "span" | "div" | "p";

export interface ScrambleTextProps {
  /** The true string. Must be plain text — it is rewritten character-wise. */
  children: string;
  /** Runs the scramble on the edge where this turns true. */
  trigger: boolean;
  /** Milliseconds to resolve the whole string. */
  duration?: number;
  /**
   * Delay before the run starts, for staggering a group. The design uses
   * `350 + i * 110` in the hero, `500 + i * 90` in the nav and `i * 90` inside
   * a reveal group.
   */
  delay?: number;
  /** Re-scrambles on hover, shorter. Ignored without a fine pointer. */
  replayOnHover?: boolean;
  as?: ScrambleTag;
  className?: string;
}

/**
 * Mono chrome that resolves out of noise glyphs.
 *
 * The animated copy is hidden from assistive tech and the real string is
 * carried by a visually hidden twin, so a screen reader never reads the noise.
 */
export function ScrambleText({
  children,
  trigger,
  duration = SCRAMBLE_DURATION,
  delay = 0,
  replayOnHover = false,
  as: Tag = "span",
  className,
}: ScrambleTextProps) {
  const { calm, finePointer } = useMotionPreference();
  const { ref, start } = useScramble<HTMLSpanElement>(children, duration);

  useEffect(() => {
    if (calm || !trigger) return;
    if (delay <= 0) {
      start();
      return;
    }
    const timeout = window.setTimeout(start, delay);
    return () => window.clearTimeout(timeout);
  }, [calm, trigger, delay, start]);

  if (calm) {
    return <Tag className={cn(className)}>{children}</Tag>;
  }

  const hover =
    replayOnHover && finePointer
      ? () => start(SCRAMBLE_HOVER_DURATION)
      : undefined;

  return (
    <Tag className={cn(className)} onMouseOver={hover}>
      <span className="sr-only">{children}</span>
      <span ref={ref} aria-hidden="true">
        {children}
      </span>
    </Tag>
  );
}

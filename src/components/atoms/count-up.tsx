"use client";

import { useEffect } from "react";

import { useCountUp } from "@/hooks/use-count-up";
import { useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

export interface CountUpProps {
  /** The number counted to. */
  value: number;
  /** Zero-padding width — the design's `data-pad`, which defaults to 2. */
  pad?: number;
  /** Starts the count on the edge where this turns true. */
  trigger: boolean;
  className?: string;
}

/**
 * A zero-padded figure counting up from zero on an ease-out-cubic curve.
 *
 * The running value is written straight to the DOM by the hook, so the
 * intermediate figures never reach assistive tech: the animated copy is hidden
 * and a visually hidden twin carries the settled number from the first paint.
 */
export function CountUp({ value, pad = 2, trigger, className }: CountUpProps) {
  const { calm } = useMotionPreference();
  const { ref, start } = useCountUp<HTMLSpanElement>(value, pad);

  const settled = String(value).padStart(pad, "0");

  useEffect(() => {
    if (calm || !trigger) return;
    start();
  }, [calm, trigger, start]);

  if (calm) {
    return <span className={cn(className)}>{settled}</span>;
  }

  return (
    <span className={cn(className)}>
      <span className="sr-only">{settled}</span>
      {/* The design's markup ships the padded zero as the resting state, so the
          figure occupies its final width before the count begins. */}
      <span ref={ref} aria-hidden="true">
        {String(0).padStart(pad, "0")}
      </span>
    </span>
  );
}

"use client";

import type { CSSProperties } from "react";

import type { DisciplineVisual as DisciplineVisualKind } from "@/content/disciplines";
import { useMotionPreference, useRevealed } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design line 186: dash and offset are both 400 — longer than the path, so the
 * stroke is fully hidden before it traces and fully gone after it exits.
 */
const ARC_DASH = 400;

/** Design line 599: the violin figure is 22 bars wide. */
const BAR_COUNT = 22;

/**
 * Design line 601-603. Height and timing are pure functions of the index, so
 * they are computed during render — no effect, and deliberately no
 * `Math.random()`, which would differ between the server and client passes.
 */
function barStyle(index: number, calm: boolean): CSSProperties {
  const height = 16 + Math.abs(Math.sin(index * 0.85)) * 48;

  const style: CSSProperties = {
    height: `${height.toFixed(0)}px`,
    // Bars bow upward from the bottom edge, like a string held at the bridge.
    transformOrigin: "50% 100%",
  };

  if (!calm) {
    // `animate-string` carries a 1s/0s shorthand; these longhands come from the
    // style attribute and so win, giving each bar its own tempo and entry.
    style.animationDuration = `${(0.9 + (index % 5) * 0.13).toFixed(2)}s`;
    style.animationDelay = `${(index * 0.055).toFixed(2)}s`;
  }

  return style;
}

export interface DisciplineVisualProps {
  visual: DisciplineVisualKind;
  className?: string;
}

/**
 * The generated figure inside a "Beyond Code" card.
 *
 * All three are ink on bone — the section inverts the page — and all three are
 * decoration: the card's heading and body already say what the figure means, so
 * assistive tech is told to skip them.
 */
export function DisciplineVisual({ visual, className }: DisciplineVisualProps) {
  const { calm } = useMotionPreference();
  const revealed = useRevealed();

  if (visual === "arc") {
    // Design lines 421-424: the stroke sits at full offset (invisible) until its
    // section reveals, then loops. Calm jumps straight to the drawn state
    // instead of animating.
    return (
      <svg
        viewBox="0 0 220 130"
        fill="none"
        aria-hidden="true"
        className={cn("block w-[min(220px,80%)] text-ink", className)}
      >
        <path
          d="M14 118 Q110 -24 206 104"
          stroke="currentColor"
          strokeWidth="3"
          className={cn(revealed && !calm && "animate-trace")}
          style={{
            strokeDasharray: ARC_DASH,
            strokeDashoffset: calm ? 0 : ARC_DASH,
          }}
        />
      </svg>
    );
  }

  if (visual === "grapple") {
    // Design lines 195-198: two shapes stacked at the same origin; the
    // keyframes are what pulls them apart and slams them together.
    return (
      <div
        aria-hidden="true"
        className={cn("relative h-[110px] w-[170px]", className)}
      >
        <div
          className={cn(
            "absolute top-[33px] left-1/2 -ml-[22px] h-11 w-11 rounded-full border-[3px] border-ink",
            !calm && "animate-grapple-a",
          )}
        />
        <div
          className={cn(
            "absolute top-[33px] left-1/2 -ml-[22px] h-11 w-11 bg-ink",
            !calm && "animate-grapple-b",
          )}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn("flex h-[110px] items-center gap-[3px]", className)}
    >
      {Array.from({ length: BAR_COUNT }, (_, index) => (
        <span
          key={index}
          className={cn("block w-1 flex-none bg-ink", !calm && "animate-string")}
          style={barStyle(index, calm)}
        />
      ))}
    </div>
  );
}

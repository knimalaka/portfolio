"use client";

import { PulseDot } from "@/components/atoms/pulse-dot";
import { ScrambleText } from "@/components/atoms/scramble-text";
import { siteConfig } from "@/config/site";
import { useRevealed, useStage } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design line 363: the badge is the first `[data-scr]` inside `#top`, so its
 * label resolves 350ms after the page enters. The 110ms step that follows it
 * belongs to `HeroMeta`, which owns the rest of the sequence.
 */
const ENTRANCE_DELAY_MS = 350;

export interface StatusBadgeProps {
  className?: string;
}

/**
 * The availability pill: a pulsing green dot beside the current status.
 *
 * Content comes from `siteConfig.availability` rather than props — the design
 * swaps both the dot and the label from a single flag (lines 293-297), and
 * splitting that across a call site would let the two disagree.
 */
export function StatusBadge({ className }: StatusBadgeProps) {
  const { hasEntered } = useStage();
  const revealed = useRevealed();
  const { isAvailable, availableLabel, bookedLabel } = siteConfig.availability;

  return (
    <div className={cn("flex items-center gap-[9px] text-bone", className)}>
      <PulseDot
        tone={isAvailable ? "live" : "muted"}
        // Booked reads as a fact, not a signal: the dot goes grey and still.
        animation={isAvailable ? "pulse" : "none"}
      />
      {/* The badge lives in the hero, which resolves on entrance; the reveal
          flag keeps it animating if a later band ever adopts it. */}
      <ScrambleText trigger={hasEntered || revealed} delay={ENTRANCE_DELAY_MS}>
        {isAvailable ? availableLabel : bookedLabel}
      </ScrambleText>
    </div>
  );
}

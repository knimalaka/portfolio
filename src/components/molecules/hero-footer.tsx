"use client";

import { ScrambleText } from "@/components/atoms/scramble-text";
import { siteConfig } from "@/config/site";
import { heroFooter } from "@/content/hero";
import { useStage } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/** Design line 363: the hero's chrome resolves at `350 + i * 110`ms. */
const ENTRANCE_DELAY_MS = 350;
const ENTRANCE_STAGGER_MS = 110;

const entranceDelay = (index: number): number =>
  ENTRANCE_DELAY_MS + index * ENTRANCE_STAGGER_MS;

export interface HeroFooterProps {
  /**
   * Position of the first cell in the hero's scramble sequence. Defaults to 3
   * because `HeroMeta` occupies 0-2 above it (design lines 63-66 precede 74-76).
   */
  startIndex?: number;
  className?: string;
}

/**
 * The rule closing the hero: name, discipline, and the scroll prompt.
 *
 * The arrow blinks on a 1.1s `steps(1)` cycle — ambient, not scroll-driven, so
 * it stays in CSS via `animate-blink`.
 */
export function HeroFooter({ startIndex = 3, className }: HeroFooterProps) {
  const { hasEntered } = useStage();

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-4 border-t border-bone/12 pt-4 font-mono text-mono-sm tracking-chrome text-muted",
        className,
      )}
    >
      <ScrambleText
        trigger={hasEntered}
        delay={entranceDelay(startIndex)}
        className="font-bold text-bone"
      >
        {siteConfig.name.toUpperCase()}
      </ScrambleText>

      <ScrambleText trigger={hasEntered} delay={entranceDelay(startIndex + 1)}>
        {siteConfig.discipline}
      </ScrambleText>

      <span className="flex items-center gap-2">
        <ScrambleText
          trigger={hasEntered}
          delay={entranceDelay(startIndex + 2)}
        >
          {heroFooter.scrollLabel}
        </ScrambleText>
        <span aria-hidden="true" className="animate-blink text-accent">
          {heroFooter.scrollGlyph}
        </span>
      </span>
    </div>
  );
}

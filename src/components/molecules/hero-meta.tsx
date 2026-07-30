"use client";

import { ScrambleText } from "@/components/atoms/scramble-text";
import { StatusBadge } from "@/components/molecules/status-badge";
import { siteConfig } from "@/config/site";
import { useStage } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design line 363: `$$('#top [data-scr]')` resolves at `350 + i * 110`ms after
 * the page enters. The hero's chrome is split across two molecules, so the
 * index is passed in rather than derived from position in the DOM.
 */
const ENTRANCE_DELAY_MS = 350;
const ENTRANCE_STAGGER_MS = 110;

const entranceDelay = (index: number): number =>
  ENTRANCE_DELAY_MS + index * ENTRANCE_STAGGER_MS;

export interface HeroMetaProps {
  /**
   * Position of the first row in the hero's scramble sequence. `StatusBadge`
   * takes this index, the two text rows take the next two — so `HeroFooter`
   * continues at `startIndex + 3`.
   */
  startIndex?: number;
  className?: string;
}

/**
 * The hero's top-right readout: availability, city, coordinates.
 *
 * Deliberately has no positioning of its own — the hero pins it against the
 * viewport, so this stays reusable and testable as a plain block.
 */
export function HeroMeta({ startIndex = 0, className }: HeroMetaProps) {
  const { hasEntered } = useStage();
  const { city, country, coordinates } = siteConfig.location;

  return (
    <div
      className={cn(
        "flex flex-col items-end gap-2 text-right font-mono text-mono-sm tracking-chrome text-muted",
        className,
      )}
    >
      <StatusBadge />
      <ScrambleText trigger={hasEntered} delay={entranceDelay(startIndex + 1)}>
        {`${city.toUpperCase()} — ${country.toUpperCase()}`}
      </ScrambleText>
      <ScrambleText trigger={hasEntered} delay={entranceDelay(startIndex + 2)}>
        {coordinates}
      </ScrambleText>
    </div>
  );
}

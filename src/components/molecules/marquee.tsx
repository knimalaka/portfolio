"use client";

import { Fragment } from "react";

import type { MarqueeRow } from "@/content/stack";
import { useMarquee } from "@/hooks/use-marquee";
import { cn } from "@/lib/utils/cn";

export type MarqueeSize = "sm" | "lg";

const SIZE_CLASS: Record<MarqueeSize, string> = {
  sm: "text-marquee-sm",
  lg: "text-marquee-lg",
};

export interface MarqueeProps {
  row: MarqueeRow;
  /** `sm` for the stack band, `lg` for the closing contact band. */
  size?: MarqueeSize;
  /**
   * Per-item horizontal padding — the belt's rhythm. `px-[1.4vw]` for the stack
   * rows, `px-[2vw]` for the contact row. Applied to the separators too.
   */
  itemClassName?: string;
  className?: string;
}

/**
 * An infinitely counter-scrolling band of display type.
 *
 * The item list is rendered twice inside one `w-max` track so the belt can wrap
 * by exactly one copy's width; the second copy is hidden from assistive tech so
 * the stack is not read out twice. The band's borders and vertical padding are
 * the caller's — pass them through `className`.
 */
export function Marquee({
  row,
  size = "sm",
  itemClassName,
  className,
}: MarqueeProps) {
  const track = useMarquee<HTMLDivElement>({
    direction: row.direction,
    speed: row.speed,
  });

  const itemClass = cn(
    "inline-block",
    // A hairline stroke, not the 1.5px used by the headline outlines.
    row.fill === "outline" && "text-outline [--outline-width:1px]",
    itemClassName,
  );
  // The separator stays accent-solid even in an outline row.
  const separatorClass = cn("inline-block text-accent", itemClassName);

  const copy = row.items.map((item, index) => (
    <Fragment key={`${item}-${index}`}>
      <span className={itemClass}>{item}</span>
      <span aria-hidden="true" className={separatorClass}>
        *
      </span>
    </Fragment>
  ));

  return (
    <div className={cn("overflow-hidden", className)}>
      <div
        ref={track}
        data-testid="marquee-track"
        className={cn(
          "flex w-max items-center whitespace-nowrap font-display font-normal uppercase will-change-transform",
          SIZE_CLASS[size],
        )}
      >
        {copy}
        {/* `contents` keeps the duplicate's items as direct flex children, so
            marking the copy aria-hidden costs nothing in layout. */}
        <span aria-hidden="true" className="contents">
          {copy}
        </span>
      </div>
    </div>
  );
}

"use client";

import type { ReactNode } from "react";

import { MonoLabel } from "@/components/atoms/mono-label";
import { ScrambleText } from "@/components/atoms/scramble-text";
import type { SectionMeta } from "@/content/types";
import { useRevealed } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design line 420: every `[data-scr]` inside a revealed group resolves at
 * `i * 90`ms. The header is the first pair in its section, so the ordinal is
 * index 0 and the caption index 1.
 */
const SCRAMBLE_STAGGER_MS = 90;

export type SectionHeaderTone = "dark" | "light";

/** The caption sits on ink in every band except the inverted "Beyond Code". */
const CAPTION_TONE: Record<SectionHeaderTone, "muted" | "dim"> = {
  dark: "muted",
  light: "dim",
};

export interface SectionHeaderProps {
  section: SectionMeta;
  /** `light` is the bone-on-ink inversion of the "Beyond Code" band. */
  tone?: SectionHeaderTone;
  /**
   * Replaces the caption entirely, for the one section that renders something
   * other than a static string (Work counts up to "FEATURED — 03").
   */
  caption?: ReactNode;
  className?: string;
}

/**
 * The numbered rule that opens each band: accent ordinal on the left, caption
 * on the right, both resolving out of noise as the section reveals.
 *
 * The bottom margin varies per section (7vh, 6vh, 4vh), so it is left to the
 * caller's `className` rather than baked in here.
 */
export function SectionHeader({
  section,
  tone = "dark",
  caption,
  className,
}: SectionHeaderProps) {
  const revealed = useRevealed();

  return (
    // Wraps as a whole below ~500px. Without `flex-wrap` both cells get
    // squeezed instead and each breaks mid-label — "004 / BEYOND CODE" needs
    // 150px but is handed 106px, so it splits across two lines. Letting the
    // caption drop to its own full-width line keeps both labels intact.
    <div className={cn("flex flex-wrap justify-between gap-x-4 gap-y-2", className)}>
      <MonoLabel tone="accent" tracking="label" className="whitespace-nowrap">
        <ScrambleText trigger={revealed}>
          {`${section.index} / ${section.label}`}
        </ScrambleText>
      </MonoLabel>

      {caption ??
        (section.caption ? (
          <MonoLabel tone={CAPTION_TONE[tone]} tracking="label">
            <ScrambleText trigger={revealed} delay={SCRAMBLE_STAGGER_MS}>
              {section.caption}
            </ScrambleText>
          </MonoLabel>
        ) : null)}
    </div>
  );
}

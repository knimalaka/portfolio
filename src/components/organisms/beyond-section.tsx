"use client";

import { RevealFade } from "@/components/atoms/reveal-fade";
import { RevealLine } from "@/components/atoms/reveal-line";
import { SegmentText } from "@/components/atoms/segment-text";
import { DisciplineCard } from "@/components/molecules/discipline-card";
import { SectionHeader } from "@/components/molecules/section-header";
import { beyond } from "@/content/copy";
import { disciplines } from "@/content/disciplines";
import { sections } from "@/content/sections";
import { useScrollSkew } from "@/hooks/use-scroll-skew";
import { RevealSection } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design line 420: every `[data-scr]` in a revealed group resolves at `i * 90`ms
 * in document order. The header contributes the ordinal and the caption, so the
 * cards' own ordinals continue the same run from index 2.
 */
const CARD_SCRAMBLE_START = 2;

/**
 * Design line 181, with the one deviation the source design could afford to
 * ignore: its bare `minmax(290px, 1fr)` forces a 290px track that overflows any
 * viewport under ~340px, so the floor is capped at the container width. The two
 * are identical from 340px up, which is every width the design was drawn for.
 */
const CARD_COLUMNS = "grid-cols-[repeat(auto-fit,minmax(min(290px,100%),1fr))]";

export interface BeyondSectionProps {
  className?: string;
}

/**
 * "Beyond Code" — the one band that inverts the palette to ink on bone, so
 * every descendant here reads its colour from `text-ink` rather than the page
 * default, and the header takes `tone="light"`.
 *
 * The grid draws only its top and left edge; each card carries its own right
 * and bottom edge (design line 181), which is what keeps the rules single-width
 * between cells however the tracks reflow.
 */
export function BeyondSection({ className }: BeyondSectionProps) {
  const heading = useScrollSkew<HTMLHeadingElement>();

  return (
    <RevealSection
      as="section"
      id="beyond"
      className={cn(
        "relative bg-bone py-section px-gutter text-ink",
        className,
      )}
    >
      {/* `flex-wrap` is ours, not the design's: the ordinal and the long caption
          together exceed 320px of gutter-inset width. */}
      <SectionHeader
        section={sections.beyond}
        tone="light"
        className="mb-stack-sm flex-wrap"
      />

      {/* `useScrollSkew` owns this element's `transform`. Anything translated
          here would be overwritten on the next frame, so the entrance motion
          lives on the lines inside instead. */}
      <h2
        ref={heading}
        className="mb-[4vh] font-display font-normal uppercase will-change-transform"
      >
        {beyond.lines.map((line, index) => (
          <RevealLine
            key={line.segments.map((segment) => segment.text).join("")}
            index={index}
            as="span"
            wrapperAs="span"
            className={cn(
              "block text-display-beyond",
              // Design line 177: the stroke inverts with the band, so the
              // utility's bone default has to be overridden to ink.
              line.fill === "outline" &&
                "text-outline [--outline-color:var(--color-ink)]",
            )}
          >
            <SegmentText segments={line.segments} />
          </RevealLine>
        ))}
      </h2>

      <RevealFade
        as="p"
        className="mb-stack max-w-[44ch] font-mono text-mono-base leading-[1.7] text-dim text-pretty"
      >
        {beyond.standfirst}
      </RevealFade>

      <div className={cn("grid border-t border-l border-ink", CARD_COLUMNS)}>
        {disciplines.map((discipline, index) => (
          <DisciplineCard
            key={discipline.id}
            discipline={discipline}
            index={CARD_SCRAMBLE_START + index}
          />
        ))}
      </div>
    </RevealSection>
  );
}

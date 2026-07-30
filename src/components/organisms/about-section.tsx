"use client";

import { RevealFade } from "@/components/atoms/reveal-fade";
import { RevealLine } from "@/components/atoms/reveal-line";
import { SegmentText } from "@/components/atoms/segment-text";
import { SectionHeader } from "@/components/molecules/section-header";
import { about } from "@/content/copy";
import { sections } from "@/content/sections";
import { useScrollSkew } from "@/hooks/use-scroll-skew";
import { RevealSection } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design lines 85-87: these lines start 120% below their clip box, not the 115%
 * every other clipped line uses. At 1.12 leading the descenders of a 115% start
 * still show above the box's edge.
 */
const LINE_DISTANCE = "120%";

export interface AboutSectionProps {
  className?: string;
}

/**
 * The statement band: numbered header, a three-line claim in Space Grotesk, and
 * a right-aligned mono footnote.
 *
 * The heading is the design's `[data-skewel]` (line 84), so `useScrollSkew`
 * owns its `transform`. The per-line entrance therefore has to live one level
 * down on the `RevealLine` children — two writers on one element would fight
 * over the property every frame.
 */
export function AboutSection({ className }: AboutSectionProps) {
  const skew = useScrollSkew<HTMLHeadingElement>();

  return (
    <RevealSection
      as="section"
      id="about"
      className={cn(
        "relative border-t border-bone/8 px-gutter py-section-lg",
        className,
      )}
    >
      {/* `flex-wrap` is inert at the design's widths; below ~430px it lets the
          caption drop under the ordinal instead of both shrinking to a crush. */}
      <SectionHeader section={sections.about} className="mb-stack flex-wrap" />

      <h2
        ref={skew}
        className="max-w-[24ch] font-medium text-heading-about tracking-[-0.02em] will-change-transform"
      >
        {about.lines.map((line, index) => (
          // A heading takes phrasing content only, so both the clip box and the
          // moving line are spans promoted to `block`.
          <RevealLine
            key={index}
            index={index}
            distance={LINE_DISTANCE}
            as="span"
            wrapperAs="span"
            className="block"
          >
            <SegmentText segments={line.segments} />
          </RevealLine>
        ))}
      </h2>

      <div className="mt-stack flex justify-end">
        {/* `min()` caps the measure at the column: 38ch of JetBrains Mono is
            wider than a 320px viewport's content box. */}
        <RevealFade
          as="p"
          className="max-w-[min(38ch,100%)] font-mono text-mono-base leading-[1.7] text-muted text-right text-pretty"
        >
          {about.footnote}
        </RevealFade>
      </div>
    </RevealSection>
  );
}

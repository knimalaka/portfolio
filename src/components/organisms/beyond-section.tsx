import { RevealFade } from "@/components/atoms/reveal-fade";
import { RevealLine } from "@/components/atoms/reveal-line";
import { SegmentText } from "@/components/atoms/segment-text";
import { SectionHeader } from "@/components/molecules/section-header";
import { beyond } from "@/content/copy";
import { sections } from "@/content/sections";
import { RevealSection } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

export interface BeyondSectionProps {
  className?: string;
}

/**
 * "Beyond Code" — a compact background note, kept deliberately quieter than the
 * bands around it: one line of display type and one paragraph.
 *
 * It is the one band that inverts the palette to ink on bone, so descendants
 * read their colour from `text-ink` and the header takes `tone="light"`.
 */
export function BeyondSection({ className }: BeyondSectionProps) {
  return (
    <RevealSection
      as="section"
      id="beyond"
      className={cn("relative bg-bone py-stack px-gutter text-ink", className)}
    >
      <SectionHeader section={sections.beyond} tone="light" className="mb-[4vh]" />

      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
        <RevealLine
          as="h2"
          className="font-display font-normal text-display-card uppercase"
        >
          {beyond.headline}
        </RevealLine>

        <RevealFade
          as="p"
          className="max-w-[52ch] font-mono text-mono-base leading-[1.7] text-dim text-pretty"
        >
          <SegmentText segments={beyond.body} />
        </RevealFade>
      </div>
    </RevealSection>
  );
}

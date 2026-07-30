import { Marquee } from "@/components/molecules/marquee";
import { SectionHeader } from "@/components/molecules/section-header";
import { sections } from "@/content/sections";
import { stackRows } from "@/content/stack";
import { RevealSection } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design lines 161/166: `padding: 0 1.4vw` per item. That is ~5px at 375px,
 * which welds each word to its separator, so the belt holds a 12px floor and
 * takes the design's viewport-relative rhythm from `sm` up.
 */
const ITEM_PADDING = "px-3 sm:px-[1.4vw]";

/**
 * Design lines 159 and 164. The two bands share an edge: row one draws it as its
 * bottom border, so row two must not draw a top border over it.
 *
 * `Marquee`'s own root is the clipping box, so passing the band's borders and
 * vertical padding through `className` lands them on exactly the element the
 * design puts them on — one box carrying `overflow:hidden`, the rule and the
 * 2.5vh padding — with no extra wrapper.
 */
const ROW_TOP = "border-y border-bone/12 py-[2.5vh]";
const ROW_BOTTOM = "border-b border-bone/12 py-[2.5vh]";

export interface StackSectionProps {
  className?: string;
}

/**
 * The two counter-scrolling tech belts.
 *
 * The section takes no horizontal padding — the bands bleed the full width and
 * the track is deliberately wider than the viewport, contained by each
 * `Marquee`'s `overflow-hidden` root. Only the header is gutter-padded.
 */
export function StackSection({ className }: StackSectionProps) {
  return (
    <RevealSection
      as="section"
      id="stack"
      className={cn("relative border-t border-bone/8 py-section", className)}
    >
      {/* `flex-wrap` only engages below ~430px, where the caption would
          otherwise shrink into a two-word-per-line column. */}
      <div className="mb-stack-sm px-gutter">
        <SectionHeader section={sections.stack} className="flex-wrap" />
      </div>

      <Marquee
        row={stackRows[0]}
        size="sm"
        itemClassName={ITEM_PADDING}
        className={ROW_TOP}
      />
      <Marquee
        row={stackRows[1]}
        size="sm"
        itemClassName={ITEM_PADDING}
        className={ROW_BOTTOM}
      />
    </RevealSection>
  );
}

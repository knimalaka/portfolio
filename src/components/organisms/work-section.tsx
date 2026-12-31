"use client";

import { CountUp } from "@/components/atoms/count-up";
import { MonoLabel } from "@/components/atoms/mono-label";
import { RevealLine } from "@/components/atoms/reveal-line";
import { ScrambleText } from "@/components/atoms/scramble-text";
import { WorkCardBody } from "@/components/molecules/work-card-body";
import { featuredCount, projects, type CardSurface } from "@/content/projects";
import { sections } from "@/content/sections";
import { useStickyStack } from "@/hooks/use-sticky-stack";
import { RevealSection, useRevealed } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/* Lookup record rather than a template string: Tailwind's scanner only sees
   class names that appear literally in the source. */
const SURFACE_CLASS: Record<CardSurface, string> = {
  ink: "bg-ink",
  "ink-soft": "bg-ink-soft",
};

/**
 * The header's two cells (design lines 95-99).
 *
 * Their own component because `useRevealed()` has to be read from *inside* the
 * `RevealSection` that provides it, and both the ordinal's scramble and the
 * featured counter start on that flag.
 */
function WorkHeaderCells() {
  const revealed = useRevealed();

  return (
    <>
      <div>
        {/* A div, not the default span: an inline label inside this block cell
            would be measured against the cell's 16px strut and so reserve a
            taller line box than the design's 12px block (line 96). */}
        <MonoLabel as="div" tone="accent" tracking="label">
          <ScrambleText trigger={revealed}>
            {`${sections.work.index} / ${sections.work.label}`}
          </ScrambleText>
        </MonoLabel>

        {/* The 14px offset belongs to the clip box, not the line inside it:
            margin on the moving element would ride up with the reveal. */}
        <RevealLine
          as="h2"
          wrapperClassName="mt-3.5"
          className="font-display font-normal text-display-section text-outline"
        >
          WORK
        </RevealLine>
      </div>

      {/* 0.1em sits between the two tracking tokens and is used only here and on
          the preloader credit, so it stays an arbitrary value.
          `whitespace-nowrap` keeps the caption a single unit, so at narrow
          widths it wraps below "WORK" instead of splitting across two lines. */}
      <div className="pb-2.5 font-mono text-mono-base tracking-[0.1em] whitespace-nowrap text-muted">
        FEATURED —{" "}
        <CountUp
          value={featuredCount}
          pad={2}
          trigger={revealed}
          className="text-accent"
        />
      </div>
    </>
  );
}

export interface WorkSectionProps {
  className?: string;
}

/**
 * Selected work: a header, then one full-height sticky card per project
 * (design lines 93-153).
 *
 * The section is deliberately *not* a `RevealSection`. The header and each card
 * are their own reveal groups, so a card's copy plays as that card arrives
 * rather than all of them having fired long before the reader reaches them.
 *
 * Each card pins at `top:0` and is covered by the next; `useStickyStack` reads
 * the following card's position to shrink and dim the one behind it. Neither the
 * card nor its inner element may carry a transform utility — the hook writes
 * `transform` on the inner, and the watermark's `-translate-y-1/2` is safe only
 * because no hook ref is attached to it.
 */
export function WorkSection({ className }: WorkSectionProps) {
  const stack = useStickyStack();

  return (
    <section
      id="work"
      className={cn("relative border-t border-bone/8", className)}
    >
      <RevealSection
        as="header"
        className="flex flex-wrap items-end justify-between gap-6 px-gutter pt-section pb-[8vh]"
      >
        <WorkHeaderCells />
      </RevealSection>

      {projects.map((project, index) => {
        const card = stack.register(index);

        return (
          <RevealSection
            key={project.id}
            as="article"
            className={cn(
              // `h-svh`, not `h-screen`: on mobile `100vh` is the *large*
              // viewport, so a toolbar would push the centred copy out of sight,
              // and `100dvh` would resize the card mid-scroll and make the whole
              // stack jump.
              "sticky top-0 h-svh overflow-hidden border-t border-bone/14",
              SURFACE_CLASS[project.surface],
            )}
          >
            <div
              ref={card.inner}
              data-testid="card-inner"
              className="absolute inset-0 flex flex-col justify-center px-gutter will-change-transform"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-[2vw] -translate-y-1/2 font-display text-[42vh] leading-none text-bone/[0.045]"
              >
                {project.index}
              </div>

              {/* At the 48px floor of the title's clamp a single display word
                  ("MANUFACTURING") is wider than a 320-375px column. Hyphenating
                  breaks it properly; `break-words` is the guarantee that it can
                  never be clipped by the card even without a hyphenation
                  dictionary. Both are off from `sm:` up, where the design's
                  typography is untouched. */}
              <WorkCardBody
                project={project}
                className="hyphens-auto break-words sm:hyphens-manual sm:break-normal"
              />
            </div>

            <div
              ref={card.dim}
              aria-hidden="true"
              data-testid="card-dim"
              className="pointer-events-none absolute inset-0 bg-ink opacity-0"
            />
          </RevealSection>
        );
      })}
    </section>
  );
}

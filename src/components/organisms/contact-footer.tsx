"use client";

import { ScrambleText } from "@/components/atoms/scramble-text";
import { ClockStrip } from "@/components/molecules/clock-strip";
import { MagneticLink } from "@/components/molecules/magnetic-link";
import { Marquee } from "@/components/molecules/marquee";
import { SectionHeader } from "@/components/molecules/section-header";
import { TalkLink } from "@/components/molecules/talk-link";
import { siteConfig, socialLinks } from "@/config/site";
import { contact } from "@/content/copy";
import { sections } from "@/content/sections";
import { contactMarquee } from "@/content/stack";
import { useCurrentYear } from "@/hooks/use-current-year";
import { useSmoothScroll } from "@/hooks/use-smooth-scroll";
import { RevealSection } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

export interface ContactFooterProps {
  className?: string;
}

/**
 * The closing band: the numbered header, the oversized mailto, the social pills
 * beside the live Colombo clock, the "CONTACT ME" belt and the footer rule.
 *
 * `data-cursor="arrow"` sits on the landmark itself (design line 213) so the
 * whole footer is one arrow zone; the cursor runtime still resolves the links
 * inside it to `link`, because an anchor wins over the zone it sits in.
 *
 * The footer carries no horizontal padding of its own — each block adds
 * `px-gutter` — so the marquee and the three rules bleed to the full width.
 */
export function ContactFooter({ className }: ContactFooterProps) {
  const onBackToTop = useSmoothScroll();
  const year = useCurrentYear();

  return (
    <RevealSection
      as="footer"
      id="contact"
      data-cursor="arrow"
      className={cn(
        "relative overflow-hidden border-t border-bone/12 bg-ink pt-section",
        className,
      )}
    >
      <div className="px-gutter">
        {/* `flex-wrap` matches design line 217 — this header's caption is a full
            sentence and shares its line with the ordinal. */}
        <SectionHeader
          section={sections.contact}
          className="mb-[4vh] flex-wrap"
        />

        <TalkLink className="mb-stack" />

        {/* Two groups that only ever share a line on wide viewports. The design's
            18px gap is kept horizontally; stacked, the vertical gap opens up so
            the pills do not sit flush against the clock. */}
        <div className="flex flex-wrap items-center justify-start gap-x-[18px] gap-y-6 pb-[8vh] sm:justify-between sm:gap-y-[18px]">
          <div className="flex flex-wrap gap-3">
            {socialLinks.map((link) => (
              <MagneticLink key={link.label} link={link} />
            ))}
          </div>

          <ClockStrip />
        </div>
      </div>

      {/* The band's border and vertical padding are the Marquee's own contract,
          so this is the design's single overflow box rather than a wrapper
          around one. `px-4` below `sm` because the design's 2vw collapses to
          7px on a phone and the repetitions run together. */}
      <Marquee
        row={contactMarquee}
        size="lg"
        itemClassName="px-4 sm:px-[2vw]"
        className="border-t border-bone/12 py-[3vh]"
      />

      <div className="flex flex-wrap justify-between gap-3.5 border-t border-bone/12 px-gutter py-[18px] font-mono text-mono-xs tracking-[0.1em] text-dim">
        <span>{siteConfig.credits.copyright(year)}</span>
        {/* Design lines 244 and 468: this is a `[data-scr-h]`, scrambling on
            hover only — the entrance run at line 364 is scoped to the nav — so
            the trigger stays closed for the lifetime of the page. */}
        <a
          href="#top"
          onClick={onBackToTop}
          className="text-muted hover:text-accent"
        >
          <ScrambleText trigger={false} replayOnHover>
            {contact.backToTop}
          </ScrambleText>
        </a>
      </div>
    </RevealSection>
  );
}

"use client";

import { NavLink } from "@/components/molecules/nav-link";
import { navLinks, siteConfig } from "@/config/site";
import { useCurrentYear } from "@/hooks/use-current-year";
import { useStage } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design line 39: 102%, not 100% — the extra 2% carries the bottom border clear
 * of the viewport edge so no hairline shows before the bar drops.
 */
const NAV_HIDDEN = "translateY(-102%)";

/**
 * Design line 351. The 150ms delay lets the preloader's wipe clear the top of
 * the screen before the bar follows it down.
 */
const NAV_TRANSITION = "transform .8s var(--ease-out-expo) .15s";

/**
 * The monogram is the first cell of the nav's scramble stagger (design line 364
 * resolves `#kn-nav [data-scr-h]` in document order), so the links continue the
 * sequence from 1 rather than restarting it.
 */
const MONOGRAM_INDEX = 0;

export interface SiteNavProps {
  className?: string;
}

/**
 * The fixed top bar: monogram on the left, section links on the right.
 *
 * Held above the viewport until `useStage().hasEntered` flips, so the bar and
 * the hero arrive on one clock rather than each on its own.
 */
export function SiteNav({ className }: SiteNavProps) {
  const { hasEntered, isInstant } = useStage();
  const year = useCurrentYear();

  return (
    <nav
      aria-label="Primary"
      className={cn(
        "fixed inset-x-0 top-0 z-[100] flex items-center justify-between gap-3 border-b border-bone/8 bg-ink/85 px-gutter py-4 will-change-transform",
        className,
      )}
      style={{
        transform: hasEntered ? "translateY(0)" : NAV_HIDDEN,
        // Design line 350: reduced motion is handed the resting bar outright.
        transition: isInstant ? undefined : NAV_TRANSITION,
      }}
    >
      {/* The em dash is a line-break opportunity, so the monogram would split
          across two lines once the bar runs short of room. */}
      <NavLink
        href="#top"
        label={siteConfig.monogram(year)}
        index={MONOGRAM_INDEX}
        variant="monogram"
        className="whitespace-nowrap"
      />

      {/* 26px is the design's gap and it only fits from `sm` up. At 16px the
          whole bar measures 24 + 53 (monogram) + 12 + 176 (four links) + 48
          (three gaps) + 24 = 337px in JetBrains Mono, so it holds one line down
          to 360px and past it. Below ~337px the row wraps — the design's own
          behaviour — rather than pushing the page sideways. */}
      <div className="flex flex-wrap justify-end gap-4 sm:gap-[26px]">
        {navLinks.map((link, index) => (
          <NavLink
            key={link.href}
            href={link.href}
            label={link.label}
            index={MONOGRAM_INDEX + 1 + index}
            accent={"accent" in link && link.accent}
          />
        ))}
      </div>
    </nav>
  );
}

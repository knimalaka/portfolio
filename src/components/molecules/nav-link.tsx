"use client";

import { ScrambleText } from "@/components/atoms/scramble-text";
import { useSmoothScroll } from "@/hooks/use-smooth-scroll";
import { useStage } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design line 364: `$$('#kn-nav [data-scr-h]')` resolves at `500 + i * 90`ms
 * once the page has entered, each run lasting 430ms — shorter than the 620ms
 * default so the whole bar settles before the hero finishes.
 */
const ENTRANCE_DELAY_MS = 500;
const ENTRANCE_STAGGER_MS = 90;
const ENTRANCE_DURATION_MS = 430;

export type NavLinkVariant = "link" | "monogram";

/** The monogram is the larger, bolder first cell of the bar (design line 40). */
const VARIANT_CLASS: Record<NavLinkVariant, string> = {
  link: "text-mono-sm tracking-[0.1em]",
  monogram: "text-mono-base font-bold tracking-chrome text-bone",
};

export interface NavLinkProps {
  href: string;
  label: string;
  /**
   * Position in the entrance stagger. The design counts the monogram as 0, so
   * the four nav items are 1-4.
   */
  index: number;
  /** The standing call to action (CONTACT) is accented at rest. */
  accent?: boolean;
  variant?: NavLinkVariant;
  className?: string;
}

/**
 * A nav anchor that resolves out of noise on page entrance and again on every
 * hover, and jumps to its section without the browser's instant hash scroll.
 */
export function NavLink({
  href,
  label,
  index,
  accent = false,
  variant = "link",
  className,
}: NavLinkProps) {
  const { hasEntered } = useStage();
  const onClick = useSmoothScroll();

  return (
    <a
      href={href}
      onClick={onClick}
      className={cn(
        // The design's global `a:hover{color:#FF4D00}`, scoped to the nav.
        "font-mono hover:text-accent",
        VARIANT_CLASS[variant],
        variant === "link" && (accent ? "text-accent" : "text-muted"),
        className,
      )}
    >
      <ScrambleText
        trigger={hasEntered}
        duration={ENTRANCE_DURATION_MS}
        delay={ENTRANCE_DELAY_MS + index * ENTRANCE_STAGGER_MS}
        replayOnHover
      >
        {label}
      </ScrambleText>
    </a>
  );
}

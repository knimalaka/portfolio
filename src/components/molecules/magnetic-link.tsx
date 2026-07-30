"use client";

import type { SocialLink } from "@/config/site";
import { useMagnetic } from "@/hooks/use-magnetic";
import { cn } from "@/lib/utils/cn";

export interface MagneticLinkProps {
  link: SocialLink;
  className?: string;
}

/**
 * A mono pill that leans towards the pointer as it passes.
 *
 * The arrow is decoration on the label rather than a separate element, matching
 * the design's single text node, and 0.1em tracking is specific to these pills
 * — neither of the two mono tracking tokens.
 */
export function MagneticLink({ link, className }: MagneticLinkProps) {
  const ref = useMagnetic<HTMLAnchorElement>();

  return (
    <a
      ref={ref}
      href={link.href}
      target={link.external ? "_blank" : undefined}
      rel={link.external ? "noreferrer" : undefined}
      className={cn(
        "inline-block rounded-full border border-bone/30 px-[22px] py-[14px] font-mono text-mono-sm tracking-[0.1em] will-change-transform hover:border-accent",
        className,
      )}
    >
      {link.label} ↗
    </a>
  );
}

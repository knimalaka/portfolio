import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export interface TechTagProps {
  /** The one highlighted technology per project card (design lines 113, 129). */
  accent?: boolean;
  className?: string;
  children?: ReactNode;
}

/**
 * A bordered pill naming one technology. Inert: not a link, not a button.
 *
 * Design lines 110-114: 1px hairline at rgba(232,230,225,0.25), 7px/12px
 * padding, 11px mono at 0.08em; the accent variant borders at
 * rgba(255,77,0,0.6).
 */
export function TechTag({ accent = false, className, children }: TechTagProps) {
  return (
    <span
      className={cn(
        "border px-3 py-[7px] font-mono text-mono-xs tracking-chrome",
        accent ? "border-accent/60 text-accent" : "border-bone/25",
        className,
      )}
    >
      {children}
    </span>
  );
}

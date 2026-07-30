"use client";

import { useLiveClock } from "@/hooks/use-live-clock";
import { cn } from "@/lib/utils/cn";

export interface LiveClockProps {
  className?: string;
}

/**
 * The wall clock in the site's home time zone, ticking once a second.
 *
 * A `<time>` rather than a `<span>`: the value is a real time, not chrome. It
 * carries no `dateTime` attribute because the pre-hydration placeholder has no
 * machine-readable equivalent, and for a running clock the text *is* the value.
 */
export function LiveClock({ className }: LiveClockProps) {
  const time = useLiveClock();

  return <time className={cn(className)}>{time}</time>;
}

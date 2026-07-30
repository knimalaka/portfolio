import { LiveClock } from "@/components/atoms/live-clock";
import { PulseDot } from "@/components/atoms/pulse-dot";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils/cn";

export interface ClockStripProps {
  className?: string;
}

/**
 * The footer's live Colombo clock: a blinking accent dot, the ticking time and
 * the zone label. Only `LiveClock` needs the browser, so the strip itself stays
 * a server component.
 */
export function ClockStrip({ className }: ClockStripProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 font-mono text-mono-sm tracking-chrome text-muted",
        className,
      )}
    >
      <PulseDot tone="accent" animation="blink" size={7} />
      <LiveClock className="text-bone" />
      <span>{siteConfig.location.utcLabel}</span>
    </div>
  );
}

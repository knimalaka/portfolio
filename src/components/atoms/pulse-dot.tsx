import { cn } from "@/lib/utils/cn";

export type PulseDotTone = "live" | "accent" | "muted";
export type PulseDotAnimation = "pulse" | "blink" | "none";

const TONE_CLASS: Record<PulseDotTone, string> = {
  live: "bg-live",
  accent: "bg-accent",
  muted: "bg-muted",
};

const ANIMATION_CLASS: Record<PulseDotAnimation, string> = {
  pulse: "animate-pulse-dot",
  blink: "animate-blink",
  none: "",
};

export interface PulseDotProps {
  tone?: PulseDotTone;
  animation?: PulseDotAnimation;
  /** Diameter in px. 8 for the availability dot, 7 for the footer clock dot. */
  size?: number;
  className?: string;
}

/**
 * The small status dot: green and pulsing beside "AVAILABLE FOR WORK"
 * (design line 62), orange and blinking beside the Colombo clock (line 230).
 */
export function PulseDot({
  tone = "live",
  animation = "pulse",
  size = 8,
  className,
}: PulseDotProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block rounded-full",
        TONE_CLASS[tone],
        ANIMATION_CLASS[animation],
        className,
      )}
      // Diameter varies by one pixel between the two uses; too fine a step to
      // earn a spacing token.
      style={{ width: size, height: size }}
    />
  );
}

import { cn } from "@/lib/utils/cn";

export interface StarBurstProps {
  className?: string;
}

/**
 * The four-bar asterisk that orbits the hero (design lines 52-57).
 *
 * Four identical rounded bars rotated about the centre of the 100x100 box.
 * Carries no intrinsic size — the caller sizes it (the hero wrapper is
 * `clamp(84px, 11vw, 160px)` square and the svg fills it).
 */
export function StarBurst({ className }: StarBurstProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="currentColor"
      aria-hidden="true"
      className={cn("block text-accent", className)}
    >
      <rect x="46" y="2" width="8" height="96" rx="4" />
      <rect x="46" y="2" width="8" height="96" rx="4" transform="rotate(45 50 50)" />
      <rect x="46" y="2" width="8" height="96" rx="4" transform="rotate(90 50 50)" />
      <rect
        x="46"
        y="2"
        width="8"
        height="96"
        rx="4"
        transform="rotate(135 50 50)"
      />
    </svg>
  );
}

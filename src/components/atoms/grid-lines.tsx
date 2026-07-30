import { cn } from "@/lib/utils/cn";

export interface GridLinesProps {
  className?: string;
}

/**
 * The four-column rule overlay that sits above the page but below the nav
 * (design lines 33-38). Three hairlines at rgba(232,230,225,0.05); the last
 * column is unruled so no line lands on the right edge.
 */
export function GridLines({ className }: GridLinesProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none fixed inset-0 z-50 flex", className)}
    >
      <div className="flex-1 border-r border-bone/5" />
      <div className="flex-1 border-r border-bone/5" />
      <div className="flex-1 border-r border-bone/5" />
      <div className="flex-1" />
    </div>
  );
}

import type { TextSegment } from "@/content/types";

export interface SegmentTextProps {
  segments: readonly TextSegment[];
  className?: string;
}

/**
 * Renders a line's emphasis runs as inline spans, lifting accented runs to the
 * orange accent. Everything else — size, weight, tracking — is inherited from
 * whatever encloses it (design line 71: `& <span accent>AI</span> BUILDER`).
 */
export function SegmentText({ segments, className }: SegmentTextProps) {
  const spans = segments.map((segment, index) => (
    <span
      // Segment text repeats across lines, so position is part of the identity.
      key={`${index}-${segment.text}`}
      className={segment.accent ? "text-accent" : undefined}
    >
      {segment.text}
    </span>
  ));

  // No wrapper unless one is asked for: the default must stay transparent to
  // the parent's own inline layout.
  if (className === undefined) {
    return <>{spans}</>;
  }

  return <span className={className}>{spans}</span>;
}

/**
 * Shared shapes for the content layer.
 *
 * Copy lives as data rather than JSX so a line can be re-ordered or reworded
 * without touching a component, and so the same line can be rendered by a
 * different organism (the hero headline and the preloader wordmark share the
 * same emphasis model).
 */

/**
 * A run of text inside a line. `accent` lifts the run to the orange accent
 * colour; `highlight` sets it in ink on an accent block, like a marker pen.
 * Everything else inherits from the line.
 */
export interface TextSegment {
  text: string;
  accent?: boolean;
  highlight?: boolean;
}

/**
 * How a display line is painted. `outline` renders hollow via the
 * `text-outline` utility; `solid` uses the current foreground colour.
 */
export type DisplayFill = "solid" | "outline";

/** A single line of display type, split into emphasis runs. */
export interface DisplayLine {
  segments: TextSegment[];
  fill?: DisplayFill;
}

/** The numbered header that opens each section. */
export interface SectionMeta {
  /** Anchor id, also used as the nav target. */
  id: string;
  /** Zero-padded ordinal shown before the slash, e.g. `"001"`. */
  index: string;
  /** Section name shown after the slash, already upper-case. */
  label: string;
  /** Right-hand caption. Omitted where a section renders its own. */
  caption?: string;
}

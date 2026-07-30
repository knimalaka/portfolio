import type { CSSProperties, ReactNode } from "react";

import type { DisplayFill } from "@/content/types";
import { cn } from "@/lib/utils/cn";

export type DisplayTextElement = "h1" | "h2" | "h3" | "div" | "span";

/** The two custom properties the `text-outline` utility reads. */
type OutlineStyle = CSSProperties & {
  "--outline-width"?: string;
  "--outline-color"?: string;
};

export interface DisplayTextProps {
  fill?: DisplayFill;
  /** Stroke width for `outline`. Utility default is 1.5px (design lines 70, 97). */
  outlineWidth?: string;
  /** Any CSS colour value, e.g. `var(--color-ink)` or `rgba(232,230,225,0.85)`. */
  outlineColor?: string;
  as?: DisplayTextElement;
  className?: string;
  children?: ReactNode;
}

/**
 * Anton display type, solid or hollow.
 *
 * Size and tracking stay with the caller: the design uses a different clamp per
 * band, and only the hero carries `letter-spacing: 0.005em` (design line 68).
 */
export function DisplayText({
  fill = "solid",
  outlineWidth,
  outlineColor,
  as: Tag = "span",
  className,
  children,
}: DisplayTextProps) {
  // The values are dynamic, so they go through the style prop rather than
  // arbitrary class syntax — Tailwind cannot generate a class it cannot see.
  const style: OutlineStyle = {};
  if (outlineWidth !== undefined) style["--outline-width"] = outlineWidth;
  if (outlineColor !== undefined) style["--outline-color"] = outlineColor;
  const hasOverride = outlineWidth !== undefined || outlineColor !== undefined;

  return (
    <Tag
      className={cn(
        "font-display font-normal uppercase",
        fill === "outline" && "text-outline",
        className,
      )}
      style={hasOverride ? style : undefined}
    >
      {children}
    </Tag>
  );
}

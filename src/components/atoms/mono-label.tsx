import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export type MonoLabelSize = "2xs" | "xs" | "sm" | "base";
export type MonoLabelTone =
  | "bone"
  | "muted"
  | "muted-strong"
  | "accent"
  | "dim"
  | "inherit";
export type MonoLabelTracking = "label" | "chrome";
export type MonoLabelElement = "span" | "div" | "p";

/* Lookup records rather than template strings: Tailwind's scanner only sees
   class names that appear literally in the source. */
const SIZE_CLASS: Record<MonoLabelSize, string> = {
  "2xs": "text-mono-2xs",
  xs: "text-mono-xs",
  sm: "text-mono-sm",
  base: "text-mono-base",
};

const TONE_CLASS: Record<MonoLabelTone, string> = {
  bone: "text-bone",
  muted: "text-muted",
  "muted-strong": "text-muted-strong",
  accent: "text-accent",
  dim: "text-dim",
  inherit: "",
};

const TRACKING_CLASS: Record<MonoLabelTracking, string> = {
  label: "tracking-label",
  chrome: "tracking-chrome",
};

export interface MonoLabelProps {
  size?: MonoLabelSize;
  tone?: MonoLabelTone;
  /** `label` (0.12em) is the section-header step; `chrome` (0.08em) is everything else. */
  tracking?: MonoLabelTracking;
  as?: MonoLabelElement;
  className?: string;
  children?: ReactNode;
}

/**
 * The JetBrains Mono chrome that labels every band of the page: section
 * ordinals, captions, meta rows, footer lines.
 */
export function MonoLabel({
  size = "sm",
  tone = "muted",
  tracking = "chrome",
  as: Tag = "span",
  className,
  children,
}: MonoLabelProps) {
  return (
    <Tag
      className={cn(
        "font-mono",
        SIZE_CLASS[size],
        TRACKING_CLASS[tracking],
        TONE_CLASS[tone],
        className,
      )}
    >
      {children}
    </Tag>
  );
}

"use client";

import { useMemo, type CSSProperties } from "react";

import type { TextSegment } from "@/content/types";
import { useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/** The design's `80 + i * 24`: a short hold, then one character every 24ms. */
const BASE_DELAY_MS = 80;
const STAGGER_MS = 24;

/** 118% clears the descenders as well as the glyph body. */
const START_OFFSET = "translateY(118%)";

/**
 * An ordinary space would collapse once every character becomes its own
 * inline-block, so word gaps are held open by a no-break space.
 */
const NBSP = " ";

type SplitTag = "span" | "div" | "p" | "h1" | "h2";

export interface SplitTextProps {
  /** Plain-string form. Ignored when `segments` is given. */
  children?: string;
  /** Emphasis-run form: an accented run keeps its colour through the split. */
  segments?: readonly TextSegment[];
  /** Runs the entrance on the edge where this turns true. */
  trigger: boolean;
  as?: SplitTag;
  className?: string;
}

interface SplitChar {
  char: string;
  /** Index across the whole line, not the run — the stagger must not restart. */
  index: number;
}

interface SplitRun {
  accent: boolean;
  chars: SplitChar[];
}

/**
 * Display type entering character by character from below.
 *
 * Requires a parent with `overflow-hidden`: the characters start below their
 * line box and are clipped until they arrive. The real string is carried by a
 * visually hidden twin, since a per-character span soup is unreadable to
 * assistive tech.
 */
export function SplitText({
  children,
  segments,
  trigger,
  as: Tag = "span",
  className,
}: SplitTextProps) {
  const { calm } = useMotionPreference();

  const { runs, plain } = useMemo(() => {
    const source: readonly TextSegment[] =
      segments ?? (children === undefined ? [] : [{ text: children }]);

    let index = 0;
    const built: SplitRun[] = source.map((segment) => ({
      accent: segment.accent === true,
      // `Array.from` splits by code point, so a composed glyph is never torn
      // in half.
      chars: Array.from(segment.text).map((char) => ({
        char,
        index: index++,
      })),
    }));

    return {
      runs: built,
      plain: source.map((segment) => segment.text).join(""),
    };
  }, [children, segments]);

  if (calm) {
    return <Tag className={cn(className)}>{plain}</Tag>;
  }

  const charStyle = (index: number): CSSProperties => ({
    transform: trigger ? "translateY(0)" : START_OFFSET,
    transition: `transform .9s var(--ease-out-expo) ${BASE_DELAY_MS + index * STAGGER_MS}ms`,
    willChange: "transform",
  });

  return (
    <Tag className={cn(className)}>
      <span className="sr-only">{plain}</span>
      <span aria-hidden="true">
        {runs.map((run, runIndex) => (
          <span
            key={runIndex}
            className={run.accent ? "text-accent" : undefined}
          >
            {run.chars.map(({ char, index }) => (
              <span
                key={index}
                className="inline-block"
                style={charStyle(index)}
              >
                {char === " " ? NBSP : char}
              </span>
            ))}
          </span>
        ))}
      </span>
    </Tag>
  );
}

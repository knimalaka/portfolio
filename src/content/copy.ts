import type { DisplayLine, TextSegment } from "./types";

/**
 * Long-form copy for the About and Beyond Code sections, plus the two
 * wordmarks. Kept apart from `sections.ts` (which holds only the numbered
 * headers) so prose edits never risk disturbing the section ordinals.
 */

/** About — the three-line statement and its right-aligned footnote. */
export const about = {
  lines: [
    { segments: [{ text: "I build enterprise systems by day" }] },
    {
      segments: [
        { text: "and " },
        { text: "AI products", accent: true },
        { text: " by passion." },
      ],
    },
    { segments: [{ text: "From factory floors to banking." }] },
  ] satisfies readonly DisplayLine[],
  footnote:
    "Full-stack from database to deploy: .NET & Java cores, React & Next.js fronts, SQL & NoSQL data, LLM pipelines. Based in Sri Lanka, shipping worldwide.",
} as const;

/** Beyond Code — a short background note, not a headline act. */
export const beyond = {
  headline: "Where the discipline comes from.",
  body: [
    { text: "Wushu", highlight: true },
    { text: ", " },
    { text: "wrestling", highlight: true },
    { text: " and " },
    { text: "violin", highlight: true },
    {
      text: " filled my school and university years. They still inspire how I build software: stay calm under pressure, and practice until it is precise.",
    },
  ] satisfies readonly TextSegment[],
} as const;

/** Contact — the oversized mailto link. */
export const contact = {
  /** Typographic apostrophe, matching the design. */
  headline: "LET’S TALK",
  backToTop: "BACK TO TOP ↑",
} as const;

/**
 * Preloader wordmark. Split into two words so each animates as its own
 * cluster, and each is given a fill: the surname is hollow.
 */
export const preloaderWords: readonly { text: string; fill: "solid" | "outline" }[] = [
  { text: "KAVINDA", fill: "solid" },
  { text: "NIMALAKA", fill: "outline" },
] as const;

export const preloader = {
  credit: (year: number) => `©${year} — COLOMBO, LK`,
} as const;

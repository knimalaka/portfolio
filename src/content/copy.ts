import type { DisplayLine } from "./types";

/**
 * Long-form copy for the About and Beyond Code sections, plus the two
 * wordmarks. Kept apart from `sections.ts` (which holds only the numbered
 * headers) so prose edits never risk disturbing the section ordinals.
 */

/** About — the three-line statement and its right-aligned footnote. */
export const about = {
  lines: [
    { segments: [{ text: "I build enterprise systems by day —" }] },
    {
      segments: [
        { text: "and " },
        { text: "AI products", accent: true },
        { text: " by passion." },
      ],
    },
    { segments: [{ text: "Engineer. Martial artist. Violinist." }] },
  ] satisfies readonly DisplayLine[],
  footnote:
    "Full-stack from database to deploy: .NET & Java cores, React & Next.js fronts, SQL & NoSQL data, LLM pipelines. Based in Sri Lanka, shipping worldwide.",
} as const;

/** Beyond Code — the inverted section's headline and standfirst. */
export const beyond = {
  lines: [
    { segments: [{ text: "DISCIPLINE," }], fill: "solid" },
    { segments: [{ text: "PRESSURE &" }], fill: "outline" },
    {
      segments: [{ text: "PRECISION" }, { text: ".", accent: true }],
      fill: "solid",
    },
  ] satisfies readonly DisplayLine[],
  standfirst:
    "Off the keyboard: wushu, wrestling, violin. The same three things that make good software.",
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
  credit: "©2026 — COLOMBO, LK",
} as const;

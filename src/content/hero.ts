import type { DisplayLine } from "./types";

/**
 * The hero headline.
 *
 * `parallaxDepth` is the per-line multiplier for the pointer parallax: the
 * lines drift by increasing amounts down the stack, which reads as depth.
 * Values match the source design (0.5 / 1.1 / 1.8).
 */
export interface HeroLine extends DisplayLine {
  parallaxDepth: number;
}

export const heroLines: readonly HeroLine[] = [
  { segments: [{ text: "SOFTWARE" }], fill: "solid", parallaxDepth: 0.5 },
  { segments: [{ text: "ENGINEER" }], fill: "outline", parallaxDepth: 1.1 },
  {
    segments: [
      { text: "& " },
      { text: "AI", accent: true },
      { text: " BUILDER" },
    ],
    fill: "solid",
    parallaxDepth: 1.8,
  },
] as const;

/** Bottom rule of the hero: name, discipline, and the scroll prompt. */
export const heroFooter = {
  scrollLabel: "SCROLL",
  scrollGlyph: "↓",
} as const;

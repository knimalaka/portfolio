import type { DisplayFill } from "./types";

/**
 * The scrolling tech-stack rows.
 *
 * `direction` is -1 for right-to-left and 1 for left-to-right; `speed` is the
 * base pixels-per-frame before the scroll-velocity boost is applied. Rows
 * counter-scroll so the band reads as two independent belts.
 */
export interface MarqueeRow {
  id: string;
  items: readonly string[];
  direction: -1 | 1;
  speed: number;
  fill: DisplayFill;
}

export const stackRows: readonly MarqueeRow[] = [
  {
    id: "backend",
    items: ["JAVA", "SPRING BOOT", "REACT", "NEXT.JS", "NODE.JS", "SQL SERVER"],
    direction: -1,
    speed: 1.3,
    fill: "solid",
  },
  {
    id: "product",
    items: [
      "POSTGRESQL",
      "REACT NATIVE",
      "EXPO",
      "TAILWIND",
      "AI / LLM",
      "N8N",
    ],
    direction: 1,
    speed: 1.1,
    fill: "outline",
  },
] as const;

/** The closing band above the footer rule. */
export const contactMarquee: MarqueeRow = {
  id: "contact",
  items: ["CONTACT ME", "CONTACT ME", "CONTACT ME"],
  direction: 1,
  speed: 0.8,
  fill: "outline",
} as const;

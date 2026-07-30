/**
 * "Beyond Code" — the three off-keyboard disciplines.
 */

/**
 * Which generated visual sits in a card's figure slot.
 *
 * - `arc`     — a self-drawing stroke (a wushu form's path)
 * - `grapple` — two shapes clashing and recoiling
 * - `strings` — a row of bars bowing at staggered intervals
 */
export type DisciplineVisual = "arc" | "grapple" | "strings";

export interface Discipline {
  id: string;
  /** Zero-padded ordinal shown at the top of the card. */
  index: string;
  title: string;
  body: string;
  visual: DisciplineVisual;
}

export const disciplines: readonly Discipline[] = [
  {
    id: "wushu",
    index: "01",
    title: "WUSHU",
    body: "Explosive control. Years of forms and full-contact repetition — economy of motion, no wasted lines.",
    visual: "arc",
  },
  {
    id: "wrestling",
    index: "02",
    title: "WRESTLING",
    body: "Pressure is a teacher. Stay calm, find the angle, win the scramble.",
    visual: "grapple",
  },
  {
    id: "violin",
    index: "03",
    title: "VIOLIN",
    body: "Timing and touch. Practice until precision is muscle memory.",
    visual: "strings",
  },
] as const;

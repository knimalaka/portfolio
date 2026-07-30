import type { SectionMeta } from "./types";

/**
 * The numbered section headers, in document order. The ordinals are content
 * rather than derived from the array index so a section can be added or
 * removed without silently renumbering the rest of the page.
 */
export const sections = {
  about: {
    id: "about",
    index: "001",
    label: "ABOUT",
    caption: "ENGINEER · MARTIAL ARTIST · VIOLINIST",
  },
  work: {
    id: "work",
    index: "002",
    label: "SELECTED WORK",
    // Renders its own caption: a "FEATURED — 03" counter.
  },
  stack: {
    id: "stack",
    index: "003",
    label: "STACK",
    caption: "TOOLS I SHIP WITH",
  },
  beyond: {
    id: "beyond",
    index: "004",
    label: "BEYOND CODE",
    caption: "DISCIPLINE · PRESSURE · PRECISION",
  },
  contact: {
    id: "contact",
    index: "005",
    label: "CONTACT",
    caption: "HAVE A ROLE OR A WILD IDEA?",
  },
} as const satisfies Record<string, SectionMeta>;

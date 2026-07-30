/**
 * Selected work — the three sticky-stacking cards.
 */

/**
 * Which canvas scene the hover preview panel paints for a card.
 *
 * - `graph`      — a force-directed candidate graph with propagating pulses
 * - `telemetry`  — a scrolling factory log beside a live KPI bar chart
 * - `atmosphere` — parallax ridgelines behind a low sun
 */
export type PreviewKind = "graph" | "telemetry" | "atmosphere";

/** Background shade for a card, so consecutive cards separate as they stack. */
export type CardSurface = "ink" | "ink-soft";

export interface ProjectTag {
  label: string;
  /** Accented tags mark the defining technology of the project. */
  accent?: boolean;
}

export interface Project {
  id: string;
  /** Zero-padded ordinal, also drawn oversized as a watermark. */
  index: string;
  /** Category line shown beside the ordinal. */
  kicker: string;
  title: string;
  summary: string;
  tags: readonly ProjectTag[];
  preview: {
    kind: PreviewKind;
    /** Caption pinned inside the preview panel. */
    label: string;
  };
  surface: CardSurface;
}

export const projects: readonly Project[] = [
  {
    id: "hirepulse",
    index: "01",
    kicker: "AI RECRUITMENT PLATFORM",
    title: "HIREPULSE AI",
    summary:
      "Job posting, AI CV shortlisting, interview scheduling and candidate tracking — recruitment, end to end.",
    tags: [
      { label: "REACT" },
      { label: "NODE.JS" },
      { label: "POSTGRESQL" },
      { label: "LLM", accent: true },
    ],
    preview: { kind: "graph", label: "HIREPULSE AI — LIVE GRAPH" },
    surface: "ink",
  },
  {
    id: "manufacturing",
    index: "02",
    kicker: "ENTERPRISE — WMS · MES",
    title: "MANUFACTURING SYSTEMS",
    summary:
      "Warehouse & manufacturing execution systems — real-time HMI dashboards and SQL Server KPI engines on the factory floor.",
    tags: [
      { label: "JAVA" },
      { label: "SPRING BOOT" },
      { label: "SQL SERVER", accent: true },
    ],
    preview: { kind: "telemetry", label: "MFG SYSTEMS — TELEMETRY" },
    surface: "ink-soft",
  },
  {
    id: "mistvale",
    index: "03",
    kicker: "WEB EXPERIENCE — HOSPITALITY",
    title: "MISTVALE ESTATE",
    summary:
      "A cinematic hotel & wedding venue site — motion-first storytelling for a misty hillside estate.",
    tags: [
      { label: "VITE" },
      { label: "REACT" },
      { label: "TAILWIND" },
      { label: "GSAP", accent: true },
    ],
    preview: { kind: "atmosphere", label: "MISTVALE — ATMOSPHERE" },
    surface: "ink",
  },
] as const;

/** Caption for the work section header: "FEATURED — 03", counted up on reveal. */
export const featuredCount = projects.length;

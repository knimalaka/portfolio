/**
 * Selected work — the sticky-stacking cards.
 */

/**
 * Which canvas scene the hover preview panel paints for a card.
 *
 * - `graph`      — a force-directed candidate graph with propagating pulses
 * - `telemetry`  — a scrolling factory log beside a live KPI bar chart
 * - `builder`    — content blocks dropping into a page layout
 * - `ledger`     — transfers crossing between accounts
 * - `feed`       — a rising feed of posts with reactions
 */
export type PreviewKind = "graph" | "telemetry" | "builder" | "ledger" | "feed";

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
      "AI CV shortlisting, interview scheduling and candidate tracking, with a chatbot integrated into Microsoft Teams.",
    tags: [
      { label: "REACT" },
      { label: "NODE.JS" },
      { label: "POSTGRESQL" },
      { label: "MS TEAMS" },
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
      "Warehouse & manufacturing execution systems, integrated with HMIs, PLCs and SAP, plus SQL Server KPI engines on the factory floor.",
    tags: [
      { label: ".NET" },
      { label: "VB .NET" },
      { label: "MSSQL", accent: true },
      { label: "HMI" },
      { label: "PLC" },
      { label: "SAP" },
    ],
    preview: { kind: "telemetry", label: "MFG SYSTEMS — TELEMETRY" },
    surface: "ink-soft",
  },
  {
    id: "cms",
    index: "03",
    kicker: "WEB PLATFORM — CONTENT MANAGEMENT",
    title: "CUSTOMIZED CMS",
    summary:
      "A content management system built to fit the business, a Next.js front end on a Java and MySQL core.",
    tags: [
      { label: "NEXT.JS", accent: true },
      { label: "JAVA" },
      { label: "MYSQL" },
    ],
    preview: { kind: "builder", label: "CMS — PAGE BUILDER" },
    surface: "ink",
  },
  {
    id: "banking",
    index: "04",
    kicker: "FINTECH — BANKING",
    title: "DIGITAL BANKING SYSTEMS",
    summary:
      "Digital banking systems, Next.js interfaces over Java and Spring Boot services, backed by MySQL and Oracle.",
    tags: [
      { label: "NEXT.JS" },
      { label: "JAVA" },
      { label: "SPRING BOOT", accent: true },
      { label: "MYSQL" },
      { label: "ORACLE" },
    ],
    preview: { kind: "ledger", label: "BANKING — TRANSFERS" },
    surface: "ink-soft",
  },
  {
    id: "social",
    index: "05",
    kicker: "WEB PLATFORM — SOCIAL",
    title: "SOCIAL MEDIA PLATFORM",
    summary:
      "Social media platform development, from the Next.js front end to the Java services and MySQL data behind it.",
    tags: [
      { label: "NEXT.JS", accent: true },
      { label: "JAVA" },
      { label: "MYSQL" },
    ],
    preview: { kind: "feed", label: "SOCIAL — LIVE FEED" },
    surface: "ink",
  },
] as const;

/** Caption for the work section header: "FEATURED — 05", counted up on reveal. */
export const featuredCount = projects.length;

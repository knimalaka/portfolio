/**
 * Manufacturing preview: a scrolling factory log beside a live KPI bar chart.
 *
 * This is the scene that makes `SceneFactory` a factory — the log buffer lives
 * in the closure, so a new instance starts with an empty terminal.
 */

import type { SceneFactory } from "../types";

/** Matches `--color-ink-panel`, `--color-accent`. */
const PANEL = "#0b0b0b";
const ACCENT = "#FF4D00";
/** `--color-live` at 0.85, the terminal's normal-status green. */
const LIVE = "rgba(61,220,132,0.85)";

const SOURCES = ["PLC-02", "WMS-CORE", "MES", "HMI-04", "KPI-ENG", "SCADA", "SAP", "LINE-7"];
const STATUSES = ["OK", "SYNC", "POLL", "ACK", "RUN", "COMMIT"];
const UNITS = ["%", "ms", "/s"];

/** A new line lands roughly four times a second. */
const LINE_INTERVAL_MS = 240;
/** Buffer depth — 14 lines is what fits above the KPI bars. */
const MAX_LINES = 14;
/** One line in five reads as an alert, enough to feel live but not alarming. */
const ALERT_CHANCE = 0.2;

const LOG_FONT = '10px "JetBrains Mono", monospace';

interface LogLine {
  text: string;
  isAlert: boolean;
}

function pick<T>(values: readonly T[]): T {
  return values[(Math.random() * values.length) | 0];
}

export const createTelemetryScene: SceneFactory = () => {
  const lines: LogLine[] = [];
  // Zero means "never", and the frame clock is always well past it, so the
  // first painted frame emits a line rather than showing an empty terminal.
  let lastEmit = 0;

  return {
    draw({ ctx, width, height, time }) {
      ctx.fillStyle = PANEL;
      ctx.fillRect(0, 0, width, height);

      if (time - lastEmit > LINE_INTERVAL_MS) {
        lastEmit = time;
        lines.push({
          text: `${pick(SOURCES)}  ${pick(STATUSES)}  ${(Math.random() * 100).toFixed(1)}${pick(UNITS)}`,
          isAlert: Math.random() < ALERT_CHANCE,
        });
        if (lines.length > MAX_LINES) lines.shift();
      }

      ctx.font = LOG_FONT;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        ctx.fillStyle = line.isAlert ? ACCENT : LIVE;
        ctx.fillText(`> ${line.text}`, 10, 18 + i * 15);
      }

      // Eight bars anchored bottom-right, filled right to left. The sixth is
      // accented so the chart has a focal reading rather than a flat block.
      for (let b = 0; b < 8; b++) {
        const barHeight = 20 + Math.abs(Math.sin(time * 0.002 + b * 1.3)) * 54;
        ctx.fillStyle = b === 5 ? ACCENT : "rgba(232,230,225,0.25)";
        ctx.fillRect(width - 16 - b * 14, height - 12 - barHeight, 8, barHeight);
      }
    },
  };
};

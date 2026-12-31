/**
 * Digital banking preview: transfers crossing between two columns of accounts.
 */

import type { SceneFactory } from "../types";

/** Matches `--color-ink-panel`, `--color-accent`, `--color-bone`. */
const PANEL = "#0b0b0b";
const ACCENT = "#FF4D00";
const BONE = "#e8e6e1";

const ACCOUNTS = 5;
const BOX_WIDTH = 52;
const BOX_HEIGHT = 22;

/** Receiving account for each sending one. */
const ROUTES: readonly number[] = [2, 0, 4, 1, 3];
const TRANSFER_MS = 2200;

const TAU = Math.PI * 2;

export const createLedgerScene: SceneFactory = () => ({
  draw({ ctx, width, height, time }) {
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, width, height);

    const left = 24 + BOX_WIDTH;
    const right = width - 24 - BOX_WIDTH;
    const rowY = (row: number) => 34 + (row * (height - 84)) / (ACCOUNTS - 1);

    ctx.lineWidth = 1;
    for (let i = 0; i < ACCOUNTS; i++) {
      const from = rowY(i);
      const to = rowY(ROUTES[i]);
      const middle = (left + right) / 2;

      ctx.strokeStyle = "rgba(255,77,0,0.28)";
      ctx.beginPath();
      ctx.moveTo(left, from);
      ctx.bezierCurveTo(middle, from, middle, to, right, to);
      ctx.stroke();

      // Each route runs on its own phase so transfers never move in lockstep.
      const t = (time / TRANSFER_MS + i * 0.37) % 1;
      const u = 1 - t;
      // The same cubic as the stroke, evaluated at t.
      const x =
        u * u * u * left + 3 * u * t * middle + t * t * t * right;
      const y =
        (u * u * u + 3 * u * u * t) * from + (3 * u * t * t + t * t * t) * to;
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, TAU);
      ctx.fill();

      for (const boxX of [24, right]) {
        const y0 = rowY(i) - BOX_HEIGHT / 2;
        ctx.strokeStyle = "rgba(232,230,225,0.3)";
        ctx.strokeRect(boxX, y0, BOX_WIDTH, BOX_HEIGHT);
        ctx.fillStyle = BONE;
        ctx.fillRect(boxX + 8, y0 + 9, 20, 4);
      }
    }
  },
});

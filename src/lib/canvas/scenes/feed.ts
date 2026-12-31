/**
 * Social platform preview: a rising feed of posts with reactions floating off
 * them. The only scene that reads the pointer — the feed leans with it.
 */

import type { SceneFactory } from "../types";

/** Matches `--color-ink-panel`, `--color-accent`. */
const PANEL = "#0b0b0b";
const ACCENT = "#FF4D00";

const POST_HEIGHT = 74;
const POST_GAP = 12;
const PITCH = POST_HEIGHT + POST_GAP;
const POST_WIDTH = 210;
/** Feed speed, in pixels per millisecond. */
const SCROLL_SPEED = 0.022;

/** Clear strip at the foot of the panel, where its caption sits. */
const CAPTION_HEIGHT = 30;

const REACTIONS = 5;
const REACTION_MS = 2600;

const TAU = Math.PI * 2;

export const createFeedScene: SceneFactory = () => ({
  draw({ ctx, width, height, time, pointerX, viewportWidth }) {
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, width, height);

    const nx = viewportWidth > 0 ? pointerX / viewportWidth - 0.5 : 0;
    const x = 28 - nx * 14;
    const scrolled = time * SCROLL_SPEED;
    const first = Math.floor(scrolled / PITCH);

    for (let i = 0; i <= Math.ceil(height / PITCH); i++) {
      // Identity follows the post, not the slot, so nothing changes mid-scroll.
      const post = first + i;
      const y = post * PITCH - scrolled;

      ctx.strokeStyle = "rgba(232,230,225,0.22)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, POST_WIDTH, POST_HEIGHT);

      ctx.fillStyle = post % 3 === 0 ? ACCENT : "rgba(232,230,225,0.6)";
      ctx.beginPath();
      ctx.arc(x + 20, y + 20, 8, 0, TAU);
      ctx.fill();

      ctx.fillStyle = "rgba(232,230,225,0.35)";
      ctx.fillRect(x + 36, y + 17, 60, 5);
      ctx.fillStyle = "rgba(232,230,225,0.18)";
      ctx.fillRect(x + 12, y + 40, 186, 5);
      ctx.fillRect(x + 12, y + 53, 90 + (post % 4) * 24, 5);
    }

    ctx.fillStyle = PANEL;
    ctx.fillRect(0, height - CAPTION_HEIGHT, width, CAPTION_HEIGHT);

    for (let i = 0; i < REACTIONS; i++) {
      const t = (time / REACTION_MS + i / REACTIONS) % 1;
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(
        width - 52 + Math.sin(t * 7 + i * 2) * 14,
        height - 20 - t * (height - 50),
        3 + (i % 3),
        0,
        TAU,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
});

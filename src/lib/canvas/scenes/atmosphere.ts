/**
 * Mistvale preview: four parallax ridgelines and three mist bands under a low
 * sun. The only scene that reads the pointer — the ridges counter-shift with it.
 */

import type { SceneFactory } from "../types";

/** Matches `--color-ink-panel`. */
const PANEL = "#0b0b0b";

/** Ridge fills, near to far. Hand-picked warm blacks, not tokens. */
const RIDGE_SHADES = ["#1a1410", "#120e0b", "#0d0b09", "#090909"];

/** Horizon sits just below centre, leaving room for the ridges to stack. */
const HORIZON_RATIO = 0.52;

/** Sampling step along a ridge, in CSS pixels. */
const RIDGE_STEP = 8;

const TAU = Math.PI * 2;

export const createAtmosphereScene: SceneFactory = () => ({
  draw({ ctx, width, height, time, pointerX, viewportWidth }) {
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, width, height);

    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#20120a");
    sky.addColorStop(0.55, "#120c08");
    sky.addColorStop(1, "#0a0a0a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const horizon = height * HORIZON_RATIO;
    // Pointer position across the whole viewport, re-centred to -0.5..0.5, so
    // the parallax tracks the page rather than the small panel.
    const nx = viewportWidth > 0 ? pointerX / viewportWidth - 0.5 : 0;

    ctx.fillStyle = "rgba(255,77,0,0.85)"; // --color-accent
    ctx.beginPath();
    ctx.arc(
      width * 0.68 - nx * 14,
      horizon - 34 + Math.sin(time * 0.0004) * 4,
      22,
      0,
      TAU,
    );
    ctx.fill();

    for (let layer = 0; layer < RIDGE_SHADES.length; layer++) {
      ctx.fillStyle = RIDGE_SHADES[layer];
      ctx.beginPath();
      ctx.moveTo(0, height);

      // Nearer layers shift further with the pointer and drift faster, which is
      // what reads as depth.
      const parallax = nx * (layer + 1) * 10;

      for (let x = 0; x <= width; x += RIDGE_STEP) {
        const y =
          horizon +
          layer * 24 +
          Math.sin(
            (x + parallax) * 0.014 + time * 0.00012 * (layer + 1) + layer * 2.3,
          ) *
            (8 + layer * 6) +
          // A second, tighter wave breaks up the primary sine into terrain.
          Math.sin((x + parallax) * 0.05 + layer * 5) * 3;
        ctx.lineTo(x, y);
      }

      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = "rgba(232,230,225,0.06)"; // --color-bone, barely there
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(0, horizon - 14 - i * 16 + Math.sin(time * 0.0005 + i) * 3, width, 1);
    }
  },
});

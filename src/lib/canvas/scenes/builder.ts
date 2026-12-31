/**
 * Customized CMS preview: content blocks dropping into a page layout one by
 * one, holding, then clearing for the next pass.
 */

import type { SceneFactory } from "../types";

/** Matches `--color-ink-panel`, `--color-accent`. */
const PANEL = "#0b0b0b";
const ACCENT = "#FF4D00";

/** Page blocks as [x, y, width, height], normalised to the panel box. */
const BLOCKS: readonly (readonly [number, number, number, number])[] = [
  [0.3, 0.1, 0.64, 0.1],
  [0.3, 0.24, 0.4, 0.3],
  [0.73, 0.24, 0.21, 0.3],
  [0.3, 0.58, 0.19, 0.22],
  [0.525, 0.58, 0.19, 0.22],
  [0.75, 0.58, 0.19, 0.22],
];

/** Sidebar rows, one per block: the entry being placed is accented. */
const ROW_GAP = 0.12;

const STEP_MS = 520;
/** Extra steps at the end of a pass during which the finished page holds. */
const HOLD_STEPS = 3;
const DROP_PX = 18;

export const createBuilderScene: SceneFactory = () => ({
  draw({ ctx, width, height, time }) {
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, width, height);

    const step = (time / STEP_MS) % (BLOCKS.length + HOLD_STEPS);

    ctx.lineWidth = 1;
    for (let i = 0; i < BLOCKS.length; i++) {
      const [x, y, w, h] = BLOCKS[i];
      const active = Math.floor(step) === i;
      const progress = Math.max(0, Math.min(1, step - i));
      const eased = 1 - Math.pow(1 - progress, 3);

      ctx.fillStyle = active ? ACCENT : "rgba(232,230,225,0.25)";
      ctx.fillRect(width * 0.06, height * (0.12 + i * ROW_GAP), width * 0.16, 6);

      // The empty slot stays outlined, so the layout reads before it fills.
      ctx.strokeStyle = "rgba(232,230,225,0.14)";
      ctx.strokeRect(width * x, height * y, width * w, height * h);

      ctx.globalAlpha = eased;
      ctx.fillStyle = active ? ACCENT : "rgba(232,230,225,0.2)";
      ctx.fillRect(
        width * x,
        height * y - (1 - eased) * DROP_PX,
        width * w,
        height * h,
      );
      ctx.globalAlpha = 1;
    }
  },
});

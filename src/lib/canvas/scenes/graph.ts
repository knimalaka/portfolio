/**
 * HirePulse AI preview: a candidate graph with pulses propagating out from
 * three of its nodes.
 */

import type { SceneFactory } from "../types";

/** Matches `--color-ink-panel`; canvas cannot read a custom property. */
const PANEL = "#0b0b0b";
/** `--color-accent` and `--color-bone`. */
const ACCENT = "#FF4D00";
const BONE = "#e8e6e1";

/** Node positions, normalised to the panel box. */
const NODES: readonly (readonly [number, number])[] = [
  [0.5, 0.5],
  [0.2, 0.3],
  [0.8, 0.25],
  [0.15, 0.72],
  [0.45, 0.15],
  [0.85, 0.7],
  [0.65, 0.85],
  [0.3, 0.88],
  [0.72, 0.45],
  [0.35, 0.55],
];

const EDGES: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [0, 8],
  [0, 9],
  [1, 4],
  [2, 4],
  [2, 8],
  [3, 9],
  [3, 7],
  [5, 8],
  [5, 6],
  [6, 7],
  [9, 7],
  [1, 3],
];

/** Pulse rings travel 160px before resetting; three of them, 60px apart. */
const PULSE_PERIOD = 160;
const PULSE_COUNT = 3;
const PULSE_OFFSET = 60;

const TAU = Math.PI * 2;

export const createGraphScene: SceneFactory = () => {
  // Resolved positions are reused every frame rather than re-allocated, since
  // this redraws at frame rate for as long as the card is hovered.
  const xs = new Float64Array(NODES.length);
  const ys = new Float64Array(NODES.length);

  return {
    draw({ ctx, width, height, time }) {
      ctx.fillStyle = PANEL;
      ctx.fillRect(0, 0, width, height);

      // Each node drifts on its own phase so the layout never looks rigid.
      for (let i = 0; i < NODES.length; i++) {
        const node = NODES[i];
        xs[i] = node[0] * width + Math.sin(time * 0.001 + i * 2.1) * 5;
        ys[i] = node[1] * height + Math.cos(time * 0.0012 + i * 1.7) * 5;
      }

      ctx.strokeStyle = "rgba(255,77,0,0.28)";
      ctx.lineWidth = 1;
      for (let e = 0; e < EDGES.length; e++) {
        const edge = EDGES[e];
        ctx.beginPath();
        ctx.moveTo(xs[edge[0]], ys[edge[0]]);
        ctx.lineTo(xs[edge[1]], ys[edge[1]]);
        ctx.stroke();
      }

      for (let k = 0; k < PULSE_COUNT; k++) {
        const radius = (time * 0.045 + k * PULSE_OFFSET) % PULSE_PERIOD;
        const source = (k * 3) % NODES.length;
        const alpha = Math.max(0, 0.5 * (1 - radius / PULSE_PERIOD)).toFixed(2);
        ctx.strokeStyle = `rgba(255,77,0,${alpha})`;
        ctx.beginPath();
        ctx.arc(xs[source], ys[source], radius, 0, TAU);
        ctx.stroke();
      }

      for (let i = 0; i < NODES.length; i++) {
        // Every third node is accented, which lands the accent on the hub.
        ctx.fillStyle = i % 3 !== 0 ? BONE : ACCENT;
        ctx.beginPath();
        ctx.arc(
          xs[i],
          ys[i],
          Math.max(1, 2.2 + Math.sin(time * 0.004 + i * 1.9) * 1.2),
          0,
          TAU,
        );
        ctx.fill();
      }
    },
  };
};

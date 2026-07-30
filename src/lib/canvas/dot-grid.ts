/**
 * The hero's dot grid: a lattice of squares that breathes on its own and is
 * pushed outward by the pointer.
 *
 * Framework-free — the caller supplies the context, the measured CSS size and
 * a pointer position already converted to canvas-local coordinates.
 */

export interface GridPoint {
  x: number;
  y: number;
}

/** Radius of the pointer's influence, in CSS pixels. */
const INFLUENCE_RADIUS = 180;

/** How far a point at the very centre of the influence field is pushed. */
const MAX_PUSH = 20;

/** Above this falloff a point flips from bone to accent. */
const ACCENT_THRESHOLD = 0.38;

/**
 * Lays out the lattice for a given canvas size.
 *
 * Spacing scales with width so wide viewports do not end up with a denser grid,
 * with a 26px floor so narrow ones stay legible as a grid rather than a wash.
 * Points start at half a step in from the edge, which keeps the margin even on
 * the leading side without needing to centre the whole lattice.
 */
export function createGridPoints(width: number, height: number): GridPoint[] {
  const spacing = Math.max(26, Math.round(width / 64));
  const points: GridPoint[] = [];

  for (let y = spacing / 2; y < height; y += spacing) {
    for (let x = spacing / 2; x < width; x += spacing) {
      points.push({ x, y });
    }
  }

  return points;
}

export interface DotGridFrame {
  ctx: CanvasRenderingContext2D;
  points: readonly GridPoint[];
  /** Canvas size in CSS pixels. */
  width: number;
  height: number;
  /** `requestAnimationFrame` timestamp, in milliseconds. */
  time: number;
  /** Pointer position relative to the canvas box, in CSS pixels. */
  pointerX: number;
  pointerY: number;
  /**
   * Paints the resting state: no wobble, no pointer influence. Used for the
   * single frame drawn under `prefers-reduced-motion`.
   */
  settled?: boolean;
}

export function drawDotGrid({
  ctx,
  points,
  width,
  height,
  time,
  pointerX,
  pointerY,
  settled = false,
}: DotGridFrame): void {
  ctx.clearRect(0, 0, width, height);

  for (let i = 0; i < points.length; i++) {
    const point = points[i];

    // Phase is seeded from the point's own position, so the whole lattice
    // ripples diagonally instead of pulsing as one block. Horizontal only.
    const wobble = settled
      ? 0
      : Math.sin(time * 0.0006 + point.y * 0.02 + point.x * 0.006) * 1.6;

    let x = point.x + wobble;
    let y = point.y;
    let falloff = 0;

    if (!settled) {
      const dx = x - pointerX;
      const dy = y - pointerY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < INFLUENCE_RADIUS) {
        falloff = 1 - distance / INFLUENCE_RADIUS;
        const push = falloff * falloff * MAX_PUSH;
        // Below half a pixel the direction vector is noise, and dividing by it
        // would fling the point across the canvas.
        if (distance > 0.5) {
          x += (dx / distance) * push;
          y += (dy / distance) * push;
        }
      }
    }

    ctx.fillStyle =
      falloff > ACCENT_THRESHOLD
        ? `rgba(255,77,0,${(0.35 + falloff * 0.6).toFixed(2)})` // --color-accent
        : `rgba(232,230,225,${(0.1 + falloff * 0.5).toFixed(2)})`; // --color-bone

    const size = 1.6 + falloff * 1.8;
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
  }
}

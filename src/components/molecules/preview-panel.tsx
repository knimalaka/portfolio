"use client";

import { useRef } from "react";

import { MonoLabel } from "@/components/atoms/mono-label";
import { usePreviewScene } from "@/hooks/use-preview-scene";
import { useCursor, useFrame, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/* All constants below are lifted from the design's loop, lines 671-679. */

/** How fast the panel's visibility eases toward 0 or 1. */
const VISIBILITY_LERP = 0.14;
/** The panel trails the pointer rather than pinning to it. */
const FOLLOW_LERP = 0.12;

/** Horizontal gap between the pointer and the panel's left edge. */
const OFFSET_X = 26;
/** The panel sits above the pointer: 240px tall plus a 44px gap. */
const OFFSET_Y = 196;
const MIN_LEFT = 8;
const MIN_TOP = 10;
/** 340px of panel plus 16px of breathing room against the right edge. */
const RIGHT_MARGIN = 356;

/** The panel shrinks toward 0.85 as it fades out and settles at 1.0. */
const SCALE_BASE = 0.85;
const SCALE_RANGE = 0.15;

/** Design line 249: the panel ships with a caption so it is never blank. */
const INITIAL_LABEL = "PREVIEW";

export interface PreviewPanelProps {
  className?: string;
}

/**
 * The canvas card that trails the cursor over a work card.
 *
 * Rendered once near the root rather than per card: it reads the hovered
 * target from `useCursor()` itself, so the work cards only have to describe
 * themselves with `data-preview`.
 */
export function PreviewPanel({ className }: PreviewPanelProps) {
  const { calm, finePointer } = useMotionPreference();

  // A cursor-following canvas has no meaning without a cursor, and it is pure
  // ornament for a reduced-motion visitor. Dropped outright rather than frozen —
  // which also keeps `PreviewSurface`'s hooks out of the tree entirely.
  if (calm || !finePointer) return null;

  return <PreviewSurface className={className} />;
}

function PreviewSurface({ className }: PreviewPanelProps) {
  const { preview } = useCursor();
  // Null while nothing is hovered: the hook then paints nothing and drops its
  // frame subscription, which is the design's `pvS > 0.02 && pvType` guard —
  // `pvS` only ever sits under the threshold on the frame a hover begins.
  const canvasRef = usePreviewScene(preview?.kind ?? null);

  const panelRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const visibility = useRef(0);
  const followX = useRef(0);
  const followY = useRef(0);
  const seeded = useRef(false);

  const active = preview !== null;

  useFrame((frame) => {
    const panel = panelRef.current;
    if (!panel) return;

    if (!seeded.current) {
      // Design line 292: the follow position starts at the pointer, so the panel
      // eases out from under the cursor rather than flying in from the origin.
      followX.current = frame.pointerX;
      followY.current = frame.pointerY;
      seeded.current = true;
    }

    visibility.current += ((active ? 1 : 0) - visibility.current) * VISIBILITY_LERP;
    followX.current += (frame.pointerX - followX.current) * FOLLOW_LERP;
    followY.current += (frame.pointerY - followY.current) * FOLLOW_LERP;

    const left = Math.max(
      MIN_LEFT,
      Math.min(followX.current + OFFSET_X, frame.viewportWidth - RIGHT_MARGIN),
    );
    const top = Math.max(MIN_TOP, followY.current - OFFSET_Y);
    const scale = SCALE_BASE + SCALE_RANGE * visibility.current;

    panel.style.opacity = visibility.current.toFixed(3);
    panel.style.transform = `translate3d(${left.toFixed(1)}px,${top.toFixed(1)}px,0) scale(${scale.toFixed(3)})`;

    // Design lines 458-461 only ever *write* the caption, never clear it, so the
    // panel keeps the last project's label while it fades out instead of blanking
    // mid-transition. Written here rather than held in state because the caption
    // belongs to the same per-frame imperative layer as the position, and a
    // hover would otherwise re-render the panel on every crossing.
    const caption = labelRef.current;
    if (caption && preview && caption.textContent !== preview.label) {
      caption.textContent = preview.label;
    }
  });

  return (
    <div
      ref={panelRef}
      aria-hidden="true"
      data-testid="preview-panel"
      className={cn(
        "pointer-events-none fixed top-0 left-0 z-[9000] h-[240px] w-[340px] border border-bone/25 bg-ink-panel opacity-0 will-change-transform",
        className,
      )}
    >
      {/* No width/height attributes: `usePreviewScene` owns the backing store so
          it can size it for the device pixel ratio. */}
      <canvas ref={canvasRef} className="block h-full w-full" />
      <MonoLabel
        as="div"
        size="2xs"
        tone="accent"
        tracking="label"
        className="absolute bottom-2 left-2.5"
      >
        <span ref={labelRef}>{INITIAL_LABEL}</span>
      </MonoLabel>
    </div>
  );
}

"use client";

import { useEffect, useRef, type CSSProperties } from "react";

import {
  useCursor,
  useFrame,
  useMotionPreference,
  type CursorState,
} from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design lines 612-614, as per-frame lerp factors rather than durations: the
 * ring trails the pointer with visible weight while the dot all but sticks to
 * it, and the gap between the two is the whole effect.
 */
const RING_LERP = 0.18;
const DOT_LERP = 0.5;

/**
 * Design line 443. The overshoot curve stays inline: it leaves the 0-1 range,
 * it is the only place in the design that uses it, and `globals.css` has no
 * token for it.
 */
const RING_TRANSITION =
  "width .3s cubic-bezier(.3,1.4,.6,1), height .3s cubic-bezier(.3,1.4,.6,1), background-color .25s, border-color .25s";

/** Design line 444. */
const LABEL_TRANSITION = "opacity .18s";

/** Both parts sit off-screen until the pointer has been located (design 276/279). */
const PARKED = "[transform:translate(-100px,-100px)]";

interface CursorShape {
  width: string;
  height: string;
  background: string;
  borderColor: string;
  mixBlendMode: CSSProperties["mixBlendMode"];
}

/**
 * Design lines 445-448. The two filled states drop out of `difference` blending
 * because an accent-on-accent ring would otherwise invert into a colour that is
 * not in the palette.
 */
const SHAPES: Record<CursorState, CursorShape> = {
  view: {
    width: "86px",
    height: "36px",
    background: "var(--color-accent)",
    borderColor: "var(--color-accent)",
    mixBlendMode: "normal",
  },
  arrow: {
    width: "64px",
    height: "64px",
    background: "var(--color-accent)",
    borderColor: "var(--color-accent)",
    mixBlendMode: "normal",
  },
  link: {
    width: "62px",
    height: "62px",
    background: "transparent",
    borderColor: "var(--color-bone)",
    mixBlendMode: "difference",
  },
  default: {
    width: "36px",
    height: "36px",
    background: "transparent",
    borderColor: "var(--color-bone)",
    mixBlendMode: "difference",
  },
};

interface CursorLabel {
  text: string;
  fontSize: string;
}

/** Only the two filled states carry a label (design lines 445-446). */
const LABELS: Partial<Record<CursorState, CursorLabel>> = {
  view: { text: "VIEW", fontSize: "var(--text-mono-xs)" },
  arrow: { text: "↗", fontSize: "24px" },
};

/** Design line 449: the filled shapes swallow the dot, so it is hidden under them. */
const DOT_HIDDEN: ReadonlySet<CursorState> = new Set<CursorState>([
  "view",
  "arrow",
]);

interface Follower {
  x: number;
  y: number;
  /**
   * False until the first frame. The design starts both followers *at* the
   * pointer (line 290: `this.cx = this.mx`), so the first frame adopts the
   * position instead of easing to it from the origin.
   */
  seeded: boolean;
}

function advance(
  follower: Follower,
  x: number,
  y: number,
  factor: number,
): void {
  if (!follower.seeded) {
    follower.x = x;
    follower.y = y;
    follower.seeded = true;
    return;
  }

  follower.x += (x - follower.x) * factor;
  follower.y += (y - follower.y) * factor;
}

/** Design line 613: the second translate centres the box on its own position. */
function transformFor(follower: Follower): string {
  return `translate3d(${follower.x}px,${follower.y}px,0) translate(-50%,-50%)`;
}

export interface CustomCursorProps {
  className?: string;
}

/**
 * The bespoke pointer: a lerped ring that changes shape over hover zones, and a
 * faster accent dot.
 *
 * Renders nothing at all without a real pointer to replace (design lines
 * 434-438) or under reduced motion, so a touch visitor never receives the
 * markup — `globals.css` only hides the native cursor under `(pointer: fine)`.
 */
export function CustomCursor({ className }: CustomCursorProps) {
  const { calm, finePointer } = useMotionPreference();

  if (calm || !finePointer) return null;

  return <CursorLayer className={className} />;
}

function CursorLayer({ className }: CustomCursorProps) {
  const { state } = useCursor();

  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  const ring = useRef<Follower>({ x: 0, y: 0, seeded: false });
  const dot = useRef<Follower>({ x: 0, y: 0, seeded: false });
  /** The last opacity written to each part, so an unchanged value is left alone. */
  const shown = useRef({ ring: "", dot: "" });

  useFrame((frame) => {
    const ringElement = ringRef.current;
    const dotElement = dotRef.current;
    if (!ringElement || !dotElement) return;

    advance(ring.current, frame.pointerX, frame.pointerY, RING_LERP);
    advance(dot.current, frame.pointerX, frame.pointerY, DOT_LERP);

    ringElement.style.transform = transformFor(ring.current);
    dotElement.style.transform = transformFor(dot.current);

    // Opacity has exactly one owner — this callback — because the design drives
    // it from two places at once (line 306 reveals both parts on the first
    // move, line 449 hides the dot under the filled shapes). Sharing the
    // property with React would let a shape re-render undo a frame's write, so
    // the state is read here instead: `useFrame` always invokes the newest
    // callback, which closes over the current `state`.
    const visible = frame.pointerActive;
    const ringOpacity = visible ? "1" : "0";
    const dotOpacity = visible && !DOT_HIDDEN.has(state) ? "1" : "0";

    if (shown.current.ring !== ringOpacity) {
      ringElement.style.opacity = ringOpacity;
      shown.current.ring = ringOpacity;
    }
    if (shown.current.dot !== dotOpacity) {
      dotElement.style.opacity = dotOpacity;
      shown.current.dot = dotOpacity;
    }
  });

  // Design lines 445-448 assign the label's text and size only in the two
  // labelled states: leaving one fades the glyph out at its own size rather
  // than snapping it back to 11px first. Holding that last value means writing
  // the node directly — a value derived during render has no memory of the
  // state it just left.
  useEffect(() => {
    const label = LABELS[state];
    const element = labelRef.current;
    if (!label || !element) return;

    element.textContent = label.text;
    element.style.fontSize = label.fontSize;
  }, [state]);

  const shape = SHAPES[state];

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        data-testid="cursor-ring"
        className={cn(
          "pointer-events-none fixed top-0 left-0 z-[9998] flex items-center justify-center rounded-full border-[1.5px] border-bone opacity-0 mix-blend-difference will-change-transform",
          PARKED,
          className,
        )}
        style={{
          width: shape.width,
          height: shape.height,
          backgroundColor: shape.background,
          borderColor: shape.borderColor,
          mixBlendMode: shape.mixBlendMode,
          transition: RING_TRANSITION,
        }}
      >
        {/* Filled by the effect above; empty until the first labelled state. */}
        <span
          ref={labelRef}
          data-testid="cursor-label"
          className="font-mono font-bold text-mono-xs leading-none tracking-[0.06em] text-ink"
          style={{
            opacity: LABELS[state] ? 1 : 0,
            transition: LABEL_TRANSITION,
          }}
        />
      </div>

      <div
        ref={dotRef}
        aria-hidden="true"
        data-testid="cursor-dot"
        className={cn(
          "pointer-events-none fixed top-0 left-0 z-[9999] size-1 rounded-full bg-accent opacity-0 will-change-transform",
          PARKED,
        )}
      />
    </>
  );
}

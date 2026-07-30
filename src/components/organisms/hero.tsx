"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

import { SplitText } from "@/components/atoms/split-text";
import { StarBurst } from "@/components/atoms/star-burst";
import { HeroFooter } from "@/components/molecules/hero-footer";
import { HeroMeta } from "@/components/molecules/hero-meta";
import { heroLines, type HeroLine } from "@/content/hero";
import { useDotGrid } from "@/hooks/use-dot-grid";
import { usePointerParallax } from "@/hooks/use-pointer-parallax";
import { useFrame, useMotionPreference, useStage } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design lines 353-356: the two decorative layers fade in on their own clocks
 * once the preloader lifts, so the fold assembles from the type outwards. The
 * grid settles at 0.55 rather than 1 — it is atmosphere, not content.
 */
const GRID_OPACITY = 0.55;
const GRID_TRANSITION = "opacity 1.4s linear .3s";
const STAR_TRANSITION = "opacity 1s linear .4s";

/**
 * Design line 619, in degrees *per frame* rather than per second: the design
 * integrates raw frame steps, so a slow idle drift of 0.35 plus up to 5 more
 * from the scroll velocity.
 */
const SPIN_IDLE_DEG = 0.35;
const SPIN_PER_VELOCITY = 0.25;
const SPIN_BOOST_LIMIT = 5;

/** Design lines 359-361: one character every 24ms. */
const CHAR_STAGGER_MS = 24;

/**
 * Design line 363 resolves `#top [data-scr]` in document order: the three meta
 * rows first, then the three footer cells. The sequence is split across two
 * molecules, so the offsets are stated here where the order is visible.
 */
const META_SCRAMBLE_START = 0;
const FOOTER_SCRAMBLE_START = 3;

/** `Array.from` counts code points, matching how `SplitText` splits a run. */
function charCount(line: HeroLine): number {
  return line.segments.reduce(
    (total, segment) => total + Array.from(segment.text).length,
    0,
  );
}

/** Characters preceding each line, so the stagger never restarts mid-headline. */
const LINE_CHAR_OFFSETS: readonly number[] = heroLines.map((_, index) =>
  heroLines.slice(0, index).reduce((total, line) => total + charCount(line), 0),
);

/**
 * The asterisk's endless rotation (design lines 617-621).
 *
 * Kept as a ref-driven frame write rather than a CSS animation because the rate
 * is scroll-coupled: a flick spins it up, and it eases back as the velocity
 * decays. Static under reduced motion — no subscription, no transform.
 */
function useStarSpin(): RefObject<HTMLDivElement | null> {
  const { calm } = useMotionPreference();
  const ref = useRef<HTMLDivElement>(null);
  const angle = useRef(0);

  useFrame((frame) => {
    const element = ref.current;
    if (!element) return;

    angle.current +=
      SPIN_IDLE_DEG +
      Math.min(
        Math.abs(frame.scrollVelocity) * SPIN_PER_VELOCITY,
        SPIN_BOOST_LIMIT,
      );

    element.style.transform = `rotate(${angle.current.toFixed(2)}deg)`;
  }, !calm);

  return ref;
}

/**
 * Releases each headline line so that the per-character stagger runs as one
 * continuous sweep across all three (design lines 359-361: `80 + i * 24` where
 * `i` counts from the first character of "SOFTWARE" to the last of "BUILDER").
 *
 * `SplitText` numbers characters from zero within its own line, so the running
 * offset is applied by holding each line's trigger back by
 * `charactersBefore * 24`ms. That is the same wall-clock schedule: a transition
 * whose style change lands 192ms late with an 80ms delay starts exactly when one
 * with a 272ms delay would.
 */
function useLineRelease(): readonly boolean[] {
  const { calm } = useMotionPreference();
  const { hasEntered } = useStage();
  const [released, setReleased] = useState<readonly boolean[]>(() =>
    LINE_CHAR_OFFSETS.map(() => false),
  );

  useEffect(() => {
    // Calm renders the finished headline outright, so there is nothing to time.
    if (!hasEntered || calm) return;

    const timers = LINE_CHAR_OFFSETS.map((offset, index) =>
      window.setTimeout(
        () =>
          setReleased((previous) =>
            previous.map((done, i) => done || i === index),
          ),
        offset * CHAR_STAGGER_MS,
      ),
    );

    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [calm, hasEntered]);

  return released;
}

export interface HeroProps {
  className?: string;
}

/**
 * The first fold: dot-grid atmosphere, the orbiting asterisk, the meta readout,
 * the three-line headline and the closing rule.
 *
 * The headline's two motions are deliberately on different elements — the clip
 * box carries the pointer parallax, the characters inside carry the entrance —
 * because both write `transform` and a shared element would let them overwrite
 * each other every frame.
 */
export function Hero({ className }: HeroProps) {
  const { hasEntered } = useStage();
  const gridRef = useDotGrid();
  const star = useStarSpin();
  const parallax = usePointerParallax();
  const released = useLineRelease();

  return (
    <header
      id="top"
      className={cn(
        // `svh`, not `vh`: on mobile `100vh` is the *large* viewport, so the
        // bottom rule would sit behind the browser toolbar on first paint.
        // `svh` is the always-visible height and equals `vh` on desktop.
        "relative flex min-h-svh flex-col justify-end overflow-hidden px-gutter pt-[90px] pb-7",
        className,
      )}
    >
      <canvas
        ref={gridRef}
        aria-hidden="true"
        data-testid="hero-canvas"
        className="absolute inset-0 h-full w-full"
        style={{
          opacity: hasEntered ? GRID_OPACITY : 0,
          transition: GRID_TRANSITION,
        }}
      />

      {/* The clamp is inline rather than tokenised: it sizes exactly one element
          in the whole design, so a token would be a name with one caller.

          The asterisk drops to 30vh below `sm`. It and the meta readout are both
          pinned top-right, and at 375px the asterisk hits its 84px floor while
          the meta stays full width — at the design's 20vh they overlap. Lowering
          it clears the readout without moving either off its corner. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[30vh] right-[7vw] z-[3] h-[clamp(84px,11vw,160px)] w-[clamp(84px,11vw,160px)] sm:top-[20vh]"
        style={{ opacity: hasEntered ? 1 : 0, transition: STAR_TRANSITION }}
      >
        <div
          ref={star}
          data-testid="hero-asterisk"
          className="h-full w-full will-change-transform"
        >
          <StarBurst className="h-full w-full" />
        </div>
      </div>

      <HeroMeta
        startIndex={META_SCRAMBLE_START}
        className="absolute top-[92px] right-gutter z-[4]"
      />

      <h1 className="relative z-[4] mb-[5vh] font-display font-normal tracking-[0.005em] uppercase">
        {heroLines.map((line, index) => (
          <span
            key={line.parallaxDepth}
            ref={parallax.register(line.parallaxDepth)}
            className="block overflow-hidden will-change-transform"
          >
            <SplitText
              segments={line.segments}
              trigger={released[index]}
              className={cn(
                "block text-display-hero",
                line.fill === "outline" && "text-outline",
              )}
            />
          </span>
        ))}
      </h1>

      <HeroFooter
        startIndex={FOOTER_SCRAMBLE_START}
        className="relative z-[4]"
      />
    </header>
  );
}

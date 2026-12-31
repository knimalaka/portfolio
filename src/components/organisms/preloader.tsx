"use client";

import { useEffect, useRef, useState } from "react";

import { preloader, preloaderWords } from "@/content/copy";
import { useCurrentYear } from "@/hooks/use-current-year";
import { useFrame, useStage } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/* Every constant below comes from the design's `runPreloader`, lines 321-346. */

/** The first letter arrives 180ms in, each following one 40ms later. */
const LETTER_DELAY_MS = 180;
const LETTER_STAGGER_MS = 40;
/** 115% of the line box, so the glyph sits fully below its own clip. */
const LETTER_START = "translateY(115%)";

/** The counter's whole run: 000 to 100 on an ease-out-cubic curve. */
const COUNT_DURATION_MS = 1350;
const COUNT_TARGET = 100;
const COUNT_PAD = 3;

/** The beat the design leaves between the counter landing and the wipe. */
const WIPE_DELAY_MS = 200;
/**
 * The wipe itself is .85s; the overlay is torn down 880ms after it starts, so
 * the clip has certainly closed before the DOM goes away.
 */
const EXIT_MS = 880;

const WORDMARK = preloaderWords.map((word) => word.text).join(" ");

interface PreloaderLetter {
  char: string;
  /**
   * Position in the stagger, counted across the whole wordmark: the surname
   * continues the sequence rather than restarting it.
   */
  index: number;
}

interface PreloaderCluster {
  fill: "solid" | "outline";
  letters: readonly PreloaderLetter[];
}

const LETTER_CLUSTERS: readonly PreloaderCluster[] = (() => {
  let index = 0;
  return preloaderWords.map((word) => ({
    fill: word.fill,
    letters: Array.from(word.text).map((char) => ({ char, index: index++ })),
  }));
})();

export interface PreloaderProps {
  className?: string;
}

/**
 * The full-screen intro.
 *
 * The wordmark rises letter by letter while a counter runs to 100, then the
 * whole panel clips upward off the top of the viewport and hands the page over
 * through `useStage().onEntered()`.
 */
export function Preloader({ className }: PreloaderProps) {
  const { hasEntered, isInstant } = useStage();

  // A reduced-motion visitor must never see the intro at all, and once the
  // stage has entered the overlay is gone for good. Unmounting rather than
  // hiding also releases the scroll lock through the overlay's own cleanup.
  if (isInstant || hasEntered) return null;

  return <PreloaderOverlay className={className} />;
}

function PreloaderOverlay({ className }: PreloaderProps) {
  const { onEntered } = useStage();
  const year = useCurrentYear();

  const counterRef = useRef<HTMLDivElement>(null);
  /** `null` while idle, the run's start timestamp while the counter is live. */
  const startedAt = useRef<number | null>(null);

  const [lettersIn, setLettersIn] = useState(false);
  const [wiping, setWiping] = useState(false);

  useFrame((frame) => {
    const began = startedAt.current;
    if (began === null) return;

    const element = counterRef.current;
    if (!element) {
      startedAt.current = null;
      return;
    }

    const p = Math.min(1, (frame.time - began) / COUNT_DURATION_MS);
    const eased = 1 - Math.pow(1 - p, 3);
    element.textContent = String(Math.round(eased * COUNT_TARGET)).padStart(
      COUNT_PAD,
      "0",
    );

    if (p >= 1) startedAt.current = null;
  });

  useEffect(() => {
    const root = document.documentElement;
    // Nothing may scroll behind the overlay, and a restored scroll position
    // would leave the page mid-fold when the wipe lands.
    root.style.overflow = "hidden";
    window.scrollTo(0, 0);

    // `performance.now()` shares its time origin with the frame timestamp.
    startedAt.current = performance.now();

    const timers = [
      // Deferred by a task so the browser paints the letters at their start
      // offset first; applied in the same commit there would be nothing for
      // the transition to interpolate from.
      window.setTimeout(() => setLettersIn(true), 0),
      window.setTimeout(() => setWiping(true), COUNT_DURATION_MS + WIPE_DELAY_MS),
      window.setTimeout(
        () => {
          root.style.overflow = "";
          onEntered();
        },
        COUNT_DURATION_MS + WIPE_DELAY_MS + EXIT_MS,
      ),
    ];

    return () => {
      for (const timer of timers) window.clearTimeout(timer);
      root.style.overflow = "";
    };
  }, [onEntered]);

  return (
    <div
      role="presentation"
      data-testid="preloader"
      className={cn(
        "fixed inset-0 z-[9990] flex items-center justify-center bg-ink",
        className,
      )}
      style={{
        // The resting shape is spelled out rather than left as `none`, which
        // clip-path cannot interpolate away from.
        clipPath: wiping ? "inset(0px 0px 100% 0px)" : "inset(0px 0px 0px 0px)",
        transition: "clip-path .85s var(--ease-in-out-expo)",
      }}
    >
      {/* Per-letter spans are unreadable to assistive tech, so the name is
          carried once by a visually hidden twin. */}
      <span className="sr-only">{WORDMARK}</span>
      <div
        aria-hidden="true"
        className="flex flex-wrap justify-center gap-[clamp(14px,2.5vw,34px)] px-5 font-display text-display-letter"
        style={{
          transform: wiping ? "translateY(-70px)" : "translateY(0)",
          opacity: wiping ? 0 : 1,
          transition:
            "transform .85s var(--ease-in-out-expo), opacity .6s linear .1s",
        }}
      >
        {LETTER_CLUSTERS.map((cluster, clusterIndex) => (
          <span key={clusterIndex} className="inline-flex">
            {cluster.letters.map(({ char, index }) => (
              <span key={index} className="inline-block overflow-hidden">
                <span
                  className={cn(
                    "inline-block",
                    cluster.fill === "outline"
                      ? "text-outline [--outline-width:1.2px]"
                      : "text-bone",
                  )}
                  style={{
                    transform: lettersIn ? "translateY(0)" : LETTER_START,
                    transition: `transform .75s var(--ease-out-expo) ${LETTER_DELAY_MS + index * LETTER_STAGGER_MS}ms`,
                    willChange: "transform",
                  }}
                >
                  {char}
                </span>
              </span>
            ))}
          </span>
        ))}
      </div>

      <div className="absolute bottom-[22px] left-6 font-mono text-mono-sm tracking-[0.1em] text-dim">
        {preloader.credit(year)}
      </div>
      {/* Digits change every frame; announcing them would be noise. */}
      <div
        ref={counterRef}
        aria-hidden="true"
        className="absolute right-6 bottom-[14px] font-mono font-bold text-counter text-accent"
      >
        000
      </div>
    </div>
  );
}

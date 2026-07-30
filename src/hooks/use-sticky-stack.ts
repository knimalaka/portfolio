"use client";

import { useCallback, useMemo, useRef } from "react";

import { useFrame, useMotionPreference } from "@/lib/motion";

/**
 * Design lines 648-649: as the next card slides over it, a card shrinks by up to
 * 8% and a black veil rises to 55% opacity, so the outgoing card reads as
 * receding rather than as simply being covered.
 *
 * The rounding is part of the contract, not cosmetic: quantising the values is
 * what lets neighbouring frames produce the same style string.
 */
const SCALE_DEPTH = 0.08;
const SCALE_PRECISION = 4;
const DIM_OPACITY = 0.55;
const DIM_PRECISION = 3;

/**
 * Design line 646: a card is restyled only once its progress has moved by more
 * than a thousandth. Cards sit parked at p = 0 or p = 1 for most of the page, so
 * this turns thousands of identical style writes a second into none.
 */
const PROGRESS_EPSILON = 0.001;

/** Attach to one of a card's three elements. */
export type StickyCardRef = (element: HTMLElement | null) => void;

export interface StickyCardRefs {
  /**
   * The element that scales. This hook owns its `transform`, so it must carry
   * no transform utility of its own — the two would overwrite each other.
   */
  inner: StickyCardRef;
  /** The full-bleed veil whose opacity is driven. */
  dim: StickyCardRef;
}

interface StickyCard {
  /**
   * The sticky card box itself, resolved from the inner element's parent.
   *
   * It is not a ref of its own because the card element is a `RevealSection`,
   * which keeps its own ref and spreads the rest of its props *after* it —
   * passing one down would silently disable that card's reveal. The parent link
   * is exact where a proxy element would not be: the inner is `inset-0` inside a
   * 1px-bordered card, and this hook scales it, so its own rect is both offset
   * and moving.
   */
  card: HTMLElement | null;
  inner: HTMLElement | null;
  dim: HTMLElement | null;
  /** Progress at the last write; -1 so the first frame always writes (line 301). */
  progress: number;
}

export interface StickyStackHandle {
  /**
   * The refs for the card at `index`, for use inside a `.map()` over the cards.
   * Stable per index, so it is safe to call during render.
   *
   * Indices must be the contiguous 0..n-1 of the source array: a card's progress
   * is driven by the *next* card, which is looked up as `index + 1`.
   */
  register: (index: number) => StickyCardRefs;
}

/**
 * Applies one card's receding state, if its progress has moved enough to be
 * worth a style write.
 *
 * The write lives here, beside the registry's other mutations, rather than
 * inline in the frame callback: the callback stays a reader that measures and
 * hands off, and the card entry owns its own memoised progress.
 */
function applyProgress(entry: StickyCard, p: number): void {
  if (Math.abs(entry.progress - p) <= PROGRESS_EPSILON) return;
  entry.progress = p;

  const { inner, dim } = entry;
  if (inner) {
    inner.style.transform = `scale(${(1 - SCALE_DEPTH * p).toFixed(SCALE_PRECISION)})`;
  }
  if (dim) {
    dim.style.opacity = (DIM_OPACITY * p).toFixed(DIM_PRECISION);
  }
}

function entryFor(cards: Map<number, StickyCard>, index: number): StickyCard {
  const existing = cards.get(index);
  if (existing) return existing;

  const created: StickyCard = {
    card: null,
    inner: null,
    dim: null,
    progress: -1,
  };
  cards.set(index, created);
  return created;
}

/**
 * The card-overlap effect behind the sticky work stack (design lines 640-652).
 *
 * Every card is `sticky; top:0; height:100svh`, so each one is overlaid by the
 * next rather than scrolled past. Progress for a card is read from the card
 * *after* it — `1 - nextTop / viewportHeight`, clamped — which reaches 1 exactly
 * as that next card pins to the top of the viewport. The last card has nothing
 * over it and is therefore never touched.
 *
 * Under reduced motion nothing is measured and nothing is written: the cards
 * still stack, unscaled and undimmed, which is the finished state anyway.
 */
export function useStickyStack(): StickyStackHandle {
  const { calm } = useMotionPreference();

  const cards = useRef(new Map<number, StickyCard>());
  const refs = useRef(new Map<number, StickyCardRefs>());

  const register = useCallback((index: number): StickyCardRefs => {
    const cached = refs.current.get(index);
    if (cached) return cached;

    const handle: StickyCardRefs = {
      inner: (element) => {
        const entry = entryFor(cards.current, index);
        entry.inner = element;
        entry.card = element?.parentElement ?? null;
      },
      dim: (element) => {
        entryFor(cards.current, index).dim = element;
      },
    };

    refs.current.set(index, handle);
    return handle;
  }, []);

  useFrame((frame) => {
    const { viewportHeight } = frame;
    if (viewportHeight === 0) return;

    for (const [index, entry] of cards.current) {
      const next = cards.current.get(index + 1)?.card;
      // No next card means the last one, which never recedes (design line 642
      // stops one short of the end).
      if (!next) continue;

      // The rect is the signal, so it is read fresh every frame rather than
      // cached: what changes as the page scrolls is precisely this value.
      const p = Math.max(
        0,
        Math.min(1, 1 - next.getBoundingClientRect().top / viewportHeight),
      );

      applyProgress(entry, p);
    }
  }, !calm);

  return useMemo<StickyStackHandle>(() => ({ register }), [register]);
}

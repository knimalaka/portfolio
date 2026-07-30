"use client";

import type { CSSProperties, ReactNode } from "react";

import { useMotionPreference, useRevealed } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * The design's `d = 140 + i * 90`. The 140ms floor lets the clipped lines of
 * the same group start moving before their supporting copy fades in.
 */
const BASE_DELAY_MS = 140;
const STAGGER_MS = 90;

type RevealFadeTag = "div" | "span" | "p" | "li" | "h2" | "h3";

export interface RevealFadeProps {
  children: ReactNode;
  /** Position in the reveal group; sets the delay to `140 + index * 90`ms. */
  index?: number;
  /** How far below its resting place the element starts. */
  distance?: string;
  as?: RevealFadeTag;
  /** Overrides the enclosing `RevealSection`. Only needed outside one. */
  trigger?: boolean;
  className?: string;
}

/**
 * Supporting copy drifting up into place as it fades in.
 *
 * Unclipped, unlike `RevealLine` — the fade does the concealing, so the
 * element needs no overflow box of its own.
 */
export function RevealFade({
  children,
  index = 0,
  distance = "28px",
  as: Tag = "div",
  trigger,
  className,
}: RevealFadeProps) {
  const { calm } = useMotionPreference();
  const revealed = useRevealed();
  const active = trigger ?? revealed;

  const delay = BASE_DELAY_MS + index * STAGGER_MS;

  // Opacity runs linear and shorter than the transform, so the element is
  // fully legible before it finishes settling.
  const style: CSSProperties = calm
    ? {}
    : {
        transform: active ? "translateY(0)" : `translateY(${distance})`,
        opacity: active ? 1 : 0,
        transition: `transform .9s var(--ease-out-expo) ${delay}ms, opacity .7s linear ${delay}ms`,
        willChange: "transform",
      };

  return (
    <Tag className={cn(className)} style={style}>
      {children}
    </Tag>
  );
}

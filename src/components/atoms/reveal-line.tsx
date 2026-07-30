"use client";

import type { CSSProperties, ReactNode } from "react";

import { useMotionPreference, useRevealed } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/** The design's `transform 1s ... ' + (i * 90) + 'ms'`. */
const STAGGER_MS = 90;

type RevealLineTag = "div" | "span" | "p" | "h1" | "h2" | "h3";

export interface RevealLineProps {
  children: ReactNode;
  /** Position in the reveal group; sets the delay to `index * 90`ms. */
  index?: number;
  /**
   * How far below the clip box the line starts. 115% for display type; the
   * About heading uses 120% because its lines carry more leading.
   */
  distance?: string;
  /** Tag of the moving element. */
  as?: RevealLineTag;
  /**
   * Overrides the enclosing `RevealSection`. Only needed outside one — e.g.
   * a line held back until the preloader has lifted.
   */
  trigger?: boolean;
  /** Applied to the moving element, where the type styles belong. */
  className?: string;
  /** Applied to the clipping box, for spacing around the line. */
  wrapperClassName?: string;
  /** `span` keeps the markup valid when the clip box sits inside a heading. */
  wrapperAs?: "div" | "span";
}

/**
 * A single line of type sliding up out of a clipping box.
 *
 * The transition is declared from the first render so nothing animates on
 * mount: only the transform changes when the reveal fires.
 */
export function RevealLine({
  children,
  index = 0,
  distance = "115%",
  as: Tag = "div",
  trigger,
  className,
  wrapperClassName,
  wrapperAs: Wrapper = "div",
}: RevealLineProps) {
  const { calm } = useMotionPreference();
  const revealed = useRevealed();
  const active = trigger ?? revealed;

  const style: CSSProperties = calm
    ? {}
    : {
        transform: active ? "translateY(0)" : `translateY(${distance})`,
        transition: `transform 1s var(--ease-out-expo) ${index * STAGGER_MS}ms`,
        willChange: "transform",
      };

  return (
    <Wrapper className={cn("block overflow-hidden", wrapperClassName)}>
      <Tag className={cn(className)} style={style}>
        {children}
      </Tag>
    </Wrapper>
  );
}

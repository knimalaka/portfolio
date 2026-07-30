"use client";

import { MonoLabel } from "@/components/atoms/mono-label";
import { ScrambleText } from "@/components/atoms/scramble-text";
import { DisciplineVisual } from "@/components/molecules/discipline-visual";
import type { Discipline } from "@/content/disciplines";
import { useRevealed } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/** Design line 420: `[data-scr]` elements resolve at `i * 90`ms within a group. */
const SCRAMBLE_STAGGER_MS = 90;

export interface DisciplineCardProps {
  discipline: Discipline;
  /**
   * Position in the enclosing section's scramble group, which is what sets the
   * ordinal's delay (design line 420). The "Beyond Code" header contributes two
   * scrambling labels of its own, so the first card is index 2.
   */
  index?: number;
  className?: string;
}

/**
 * One cell of the "Beyond Code" grid: ordinal, generated figure, title, body.
 *
 * The grid's outer border and column rules live on the container; each card
 * carries only its right and bottom edge. Hover wipes orange up from the bottom
 * (design line 182) — the shared `fill-up` utility, which already encodes the
 * 0.5s `ease-in-out-quart` sweep.
 */
export function DisciplineCard({
  discipline,
  index = 0,
  className,
}: DisciplineCardProps) {
  const revealed = useRevealed();

  return (
    <article
      className={cn(
        "fill-up hover:fill-up-active relative flex min-h-[420px] flex-col gap-[18px] border-r border-b border-ink p-7",
        className,
      )}
    >
      <MonoLabel as="div" size="base" tone="inherit" tracking="label">
        <ScrambleText trigger={revealed} delay={index * SCRAMBLE_STAGGER_MS}>
          {discipline.index}
        </ScrambleText>
      </MonoLabel>

      <div className="flex flex-1 items-center justify-center">
        <DisciplineVisual visual={discipline.visual} />
      </div>

      <h3 className="font-display text-display-card uppercase">
        {discipline.title}
      </h3>

      <p className="text-sm leading-[1.55] text-dim-strong text-pretty">
        {discipline.body}
      </p>
    </article>
  );
}

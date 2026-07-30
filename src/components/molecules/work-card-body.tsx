"use client";

import { MonoLabel } from "@/components/atoms/mono-label";
import { RevealFade } from "@/components/atoms/reveal-fade";
import { RevealLine } from "@/components/atoms/reveal-line";
import { ScrambleText } from "@/components/atoms/scramble-text";
import { TagList } from "@/components/molecules/tag-list";
import type { Project } from "@/content/projects";
import { useRevealed } from "@/lib/motion";
import { cn } from "@/lib/utils/cn";

/**
 * Design line 420: every `[data-scr]` in a revealed group resolves at
 * `i * 90`ms. A work card is its own reveal group, so the ordinal is 0 and the
 * kicker is 1.
 */
const SCRAMBLE_STAGGER_MS = 90;

export interface WorkCardBodyProps {
  project: Project;
  className?: string;
}

/**
 * The text block of a sticky work card: ordinal, kicker, title, summary, tags.
 *
 * Layout of the card itself — the sticky shell, the oversized index watermark,
 * the dimming overlay — belongs to the organism. This is only the column of
 * copy, and it is also the hover target: the preview and cursor hints sit on
 * the root so the whole block reacts, not just the title (design line 105).
 */
export function WorkCardBody({ project, className }: WorkCardBodyProps) {
  const revealed = useRevealed();

  return (
    <div
      className={cn("relative max-w-[min(1100px,92vw)]", className)}
      data-preview={project.preview.kind}
      data-preview-label={project.preview.label}
      data-cursor="view"
    >
      <div className="mb-5 flex flex-wrap gap-[18px]">
        <MonoLabel size="sm" tone="accent" tracking="label">
          <ScrambleText trigger={revealed}>{project.index}</ScrambleText>
        </MonoLabel>
        <MonoLabel size="sm" tone="muted" tracking="label">
          <ScrambleText trigger={revealed} delay={SCRAMBLE_STAGGER_MS}>
            {project.kicker}
          </ScrambleText>
        </MonoLabel>
      </div>

      <RevealLine
        as="h3"
        distance="115%"
        className="font-display text-display-project uppercase"
      >
        {project.title}
      </RevealLine>

      <RevealFade
        as="p"
        index={0}
        className="my-[22px] mb-[26px] max-w-[52ch] text-body-lead text-muted-strong text-pretty"
      >
        {project.summary}
      </RevealFade>

      <RevealFade index={1}>
        <TagList tags={project.tags} />
      </RevealFade>
    </div>
  );
}

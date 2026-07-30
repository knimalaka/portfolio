import { TechTag } from "@/components/atoms/tech-tag";
import type { ProjectTag } from "@/content/projects";
import { cn } from "@/lib/utils/cn";

export interface TagListProps {
  tags: readonly ProjectTag[];
  className?: string;
}

/**
 * The row of technology pills under a project summary (design lines 109-114).
 *
 * Inert and static: the reveal transition belongs to the wrapper the card puts
 * around it, so this stays a server component.
 */
export function TagList({ tags, className }: TagListProps) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {tags.map((tag) => (
        <TechTag key={tag.label} accent={tag.accent}>
          {tag.label}
        </TechTag>
      ))}
    </div>
  );
}

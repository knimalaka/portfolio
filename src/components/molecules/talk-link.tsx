import { DisplayText } from "@/components/atoms/display-text";
import { siteConfig } from "@/config/site";
import { contact } from "@/content/copy";
import { cn } from "@/lib/utils/cn";

/**
 * The design drives the fill from a pointer-move handler; hover and
 * `focus-visible` on the link itself do the same job declaratively, and give
 * keyboard users the state the JS version never reached.
 */
const CLIP_CLOSED = "[clip-path:inset(100%_0px_0px_0px)]";
const CLIP_OPEN =
  "group-hover:[clip-path:inset(0%_0px_0px_0px)] group-focus-visible:[clip-path:inset(0%_0px_0px_0px)]";

export interface TalkLinkProps {
  className?: string;
}

/**
 * The oversized mailto: hollow bone type with a solid accent copy wiping up
 * over it from the baseline.
 *
 * Two stacked copies rather than a background fill, because the wipe has to
 * reveal *solid* glyphs where the base is only a stroke. The overlay sits on
 * `inset-0` of the link, so it is guaranteed to be the same box as the base and
 * the two never drift out of register.
 */
export function TalkLink({ className }: TalkLinkProps) {
  return (
    <a
      href={`mailto:${siteConfig.email}`}
      className={cn("group relative block w-max max-w-full", className)}
    >
      <DisplayText as="span" fill="outline" className="block text-display-talk">
        {contact.headline}
      </DisplayText>
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 block transition-[clip-path] duration-700 ease-in-out-quart",
          CLIP_CLOSED,
          CLIP_OPEN,
        )}
      >
        <DisplayText as="span" className="block text-display-talk text-accent">
          {contact.headline}
        </DisplayText>
      </span>
    </a>
  );
}

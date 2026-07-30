"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
} from "react";

/**
 * Scroll-triggered reveal, scoped to a section.
 *
 * A section flips to revealed the first time it enters the viewport and never
 * flips back — entrances play once. Children read the flag through
 * `useRevealed()` and apply their own transition, staggering themselves with
 * an explicit `index` prop rather than by DOM position, so the order is
 * visible in the JSX instead of hidden in a walk of the tree.
 */
const RevealContext = createContext(false);

export function useRevealed(): boolean {
  return useContext(RevealContext);
}

/**
 * Tags that map to `HTMLElement` in React's JSX types, so one ref type covers
 * all of them. `div` is deliberately absent: this wraps landmarks, not boxes.
 */
type RevealTag = "section" | "article" | "header" | "footer";

interface RevealSectionProps extends HTMLAttributes<HTMLElement> {
  as?: RevealTag;
  /** Visible fraction that triggers the reveal. */
  threshold?: number;
}

export function RevealSection({
  as: Tag = "section",
  threshold = 0.12,
  children,
  ...rest
}: RevealSectionProps) {
  const ref = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (revealed) return;

    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [revealed, threshold]);

  return (
    <RevealContext.Provider value={revealed}>
      <Tag ref={ref} {...rest}>
        {children}
      </Tag>
    </RevealContext.Provider>
  );
}

"use client";

import { useCallback, type MouseEvent } from "react";

import { useMotionPreference } from "@/lib/motion";

/**
 * Click handler for in-page anchors.
 *
 * Scrolls to the target's document offset rather than relying on
 * `scrollIntoView`, which would fight the sticky work cards. Unknown targets
 * are left to the browser so a stale hash still behaves like a normal link.
 */
export function useSmoothScroll(): (
  event: MouseEvent<HTMLAnchorElement>,
) => void {
  const { calm } = useMotionPreference();

  return useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      const href = event.currentTarget.getAttribute("href");
      if (!href || !href.startsWith("#")) return;

      const target = document.getElementById(href.slice(1));
      if (!target) return;

      event.preventDefault();
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY,
        behavior: calm ? "auto" : "smooth",
      });
    },
    [calm],
  );
}

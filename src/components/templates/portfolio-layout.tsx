import type { ReactNode } from "react";

import { GridLines } from "@/components/atoms/grid-lines";
import { PreviewPanel } from "@/components/molecules/preview-panel";
import { CustomCursor } from "@/components/organisms/custom-cursor";
import { Preloader } from "@/components/organisms/preloader";
import { SiteNav } from "@/components/organisms/site-nav";

export interface PortfolioLayoutProps {
  children: ReactNode;
}

/**
 * The page shell: everything that persists across the whole scroll.
 *
 * Content bands are passed as children so this file stays the single place that
 * describes the page's fixed furniture, and the order of the overlays is
 * readable at a glance. Each overlay owns its own stacking level — grid rules at
 * 50, navigation at 100, the hover preview at 9000, the preloader at 9990 and
 * the cursor above everything — so DOM order here is for reading, not painting.
 *
 * Three of these render nothing at all for visitors who cannot use them: the
 * cursor and the preview panel require a fine pointer, and the preloader is
 * skipped under reduced motion.
 */
export function PortfolioLayout({ children }: PortfolioLayoutProps) {
  return (
    <div className="relative bg-ink">
      {/* First focusable element on the page: the navigation is fixed and
          persistent, so keyboard users get a way past it. */}
      <a
        href="#main"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:z-[9995] focus-visible:bg-accent focus-visible:px-4 focus-visible:py-2 focus-visible:font-mono focus-visible:text-mono-sm focus-visible:tracking-chrome focus-visible:text-ink"
      >
        SKIP TO CONTENT
      </a>

      <GridLines />
      <SiteNav />

      {children}

      <PreviewPanel />
      <Preloader />
      <CustomCursor />
    </div>
  );
}

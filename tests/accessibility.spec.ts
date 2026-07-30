import { expect, test, type Locator, type Page } from "@playwright/test";

import { siteConfig, socialLinks } from "../src/config/site";
import { featuredCount } from "../src/content/projects";
import { sections } from "../src/content/sections";

/**
 * Runs on all three projects (`desktop`, `mobile`, `calm`) — this is the
 * accessibility contract, which must hold regardless of pointer or motion
 * preference. Individual tests branch on `testInfo.project.name` where the
 * design's own contract differs (the `calm` and `mobile` sections at the
 * bottom of this file).
 */

async function waitForSettled(page: Page, projectName: string): Promise<void> {
  await page.goto("/");
  // `calm` never renders the preloader at all, so this resolves immediately;
  // the other two projects need the real ~2.4s entrance timeline plus the
  // task brief's extra settle margin. First navigation also eats Turbopack's
  // on-demand compile time, hence the generous first timeout.
  await expect(page.getByTestId("preloader")).toHaveCount(0, { timeout: 15_000 });
  if (projectName !== "calm") {
    await page.waitForTimeout(1500);
  }
}

/**
 * Reads the "clean" text of an element that is either scrambled/split
 * per-character (an `sr-only` twin carries the real string, the animated
 * copy is `aria-hidden`) or, under `calm`, rendered as the same plain string
 * directly with no twin at all — `ScrambleText`/`SplitText`/`CountUp` all
 * skip the animated markup outright when motion is reduced.
 */
async function readAccessibleText(locator: Locator, calm: boolean): Promise<string> {
  if (calm) {
    return ((await locator.textContent()) ?? "").trim();
  }
  const srOnly = locator.locator(".sr-only").first();
  return ((await srOnly.textContent()) ?? "").trim();
}

test.describe("accessibility", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    await waitForSettled(page, testInfo.project.name);
  });

  // -------------------------------------------------------------------------
  // 8. Landmarks and heading outline
  // -------------------------------------------------------------------------

  test("exactly one main/nav/footer/h1, headings never skip a level, every #hash resolves", async ({
    page,
  }) => {
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("nav")).toHaveCount(1);
    await expect(page.getByRole("navigation", { name: "Primary" })).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);

    const levels = await page.$$eval("h1,h2,h3,h4,h5,h6", (elements) =>
      elements.map((el) => Number(el.tagName.slice(1))),
    );
    expect(levels.length).toBeGreaterThan(0);

    let maxSeen = 0;
    for (const level of levels) {
      expect(
        level,
        `heading level ${level} appears before any h${level - 1}` +
          ` (max level seen so far: h${maxSeen})`,
      ).toBeLessThanOrEqual(maxSeen + 1);
      maxSeen = Math.max(maxSeen, level);
    }

    const hrefs = await page.$$eval('a[href^="#"]', (anchors) =>
      anchors.map((a) => a.getAttribute("href")!),
    );
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      const id = href.slice(1);
      // Every id on this page is a plain slug (top/about/work/...), so a
      // literal attribute-equals selector is exact and needs no escaping —
      // `CSS.escape` is a browser global, unavailable in the Node test runner.
      await expect(
        page.locator(`[id="${id}"]`),
        `${href} does not resolve to a real element id`,
      ).toHaveCount(1);
    }
  });

  // -------------------------------------------------------------------------
  // 9. Skip link
  // -------------------------------------------------------------------------

  test("the skip link is first-focusable, hidden until focus, visible on focus, and activates", async ({
    page,
  }) => {
    const skipLink = page.locator('a[href="#main"]');
    await expect(skipLink).toHaveCount(1);
    await expect(skipLink).toHaveText(/skip to content/i);

    // `sr-only` at rest: clipped to a 1px box, not merely invisible.
    const restBox = await skipLink.boundingBox();
    expect(restBox).not.toBeNull();
    expect(restBox!.width).toBeLessThanOrEqual(2);
    expect(restBox!.height).toBeLessThanOrEqual(2);

    // First Tab from a fresh load must land here before anything else.
    await page.keyboard.press("Tab");
    await expect(skipLink).toBeFocused();

    // `focus-visible:not-sr-only` restores a real, visible box.
    const focusedBox = await skipLink.boundingBox();
    expect(focusedBox).not.toBeNull();
    expect(focusedBox!.width).toBeGreaterThan(20);
    expect(focusedBox!.height).toBeGreaterThan(10);

    await page.keyboard.press("Enter");
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.id ?? null))
      .toBe("main");
  });

  // -------------------------------------------------------------------------
  // 10. Animated text stays readable
  // -------------------------------------------------------------------------

  test("hero headline, a section ordinal and the work counter read cleanly, not scrambled or doubled", async ({
    page,
  }, testInfo) => {
    const calm = testInfo.project.name === "calm";

    // Hero headline: three lines, each its own clip box (design content in
    // src/content/hero.ts).
    const heroLines = page.locator("header#top h1 > span");
    await expect(heroLines).toHaveCount(3);
    const expected = ["SOFTWARE", "ENGINEER", "& AI BUILDER"];
    for (let i = 0; i < 3; i++) {
      const text = await readAccessibleText(heroLines.nth(i), calm);
      expect(text).toBe(expected[i]);
    }

    // A section ordinal — the About header's "001 / ABOUT".
    const aboutOrdinal = page.locator("#about span.text-accent").first();
    const ordinalText = await readAccessibleText(aboutOrdinal, calm);
    expect(ordinalText).toBe(`${sections.about.index} / ${sections.about.label}`);

    // The work counter settles at "03" (featuredCount, zero-padded to 2).
    const counter = page.locator("#work header span.text-accent");
    const counterText = await readAccessibleText(counter, calm);
    expect(counterText).toBe(String(featuredCount).padStart(2, "0"));
  });

  // -------------------------------------------------------------------------
  // 11. Decoration is hidden
  // -------------------------------------------------------------------------

  test("every svg/canvas, the cursor parts, the column rules and the watermarks are aria-hidden; no <img> anywhere", async ({
    page,
  }, testInfo) => {
    await expect(page.locator("img")).toHaveCount(0);

    // Scoped to the app's own decorative graphics — the hero's asterisk and
    // the wushu arc — rather than a blanket `svg` selector: a Next.js dev-mode
    // indicator (verified absent from production, per the task brief) also
    // paints an unrelated svg, and asserting on it either way is out of scope.
    const decorativeSvgs = page.locator("header#top svg, #beyond svg");
    await expect(decorativeSvgs).toHaveCount(2);

    // The hero grid always renders; the hover preview's canvas only mounts
    // for a fine pointer under full motion (`PreviewPanel` returns `null`
    // otherwise), so `mobile`/`calm` legitimately have one canvas, not two.
    const expectedCanvases = testInfo.project.name === "desktop" ? 2 : 1;
    const canvases = page.locator("canvas");
    await expect(canvases).toHaveCount(expectedCanvases);

    const isHidden = (locator: Locator) =>
      locator.evaluateAll((elements) =>
        elements.every(
          (el) =>
            el.getAttribute("aria-hidden") === "true" ||
            el.closest('[aria-hidden="true"]') !== null,
        ),
      );

    expect(await isHidden(decorativeSvgs)).toBe(true);
    expect(await isHidden(canvases)).toBe(true);

    // The bespoke cursor's parts, when rendered (fine pointer + not calm).
    const ring = page.getByTestId("cursor-ring");
    if (await ring.count()) {
      await expect(ring).toHaveAttribute("aria-hidden", "true");
      await expect(page.getByTestId("cursor-dot")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    }

    // The four-column rule overlay (GridLines): a fixed, full-bleed,
    // pointer-events-none flex container — distinct enough from the
    // preloader (which shares `fixed`+`flex` but not `pointer-events-none`
    // +`inset-0` together) to select without a dedicated test id.
    const gridLines = page.locator(
      "div.pointer-events-none.fixed.inset-0.flex[aria-hidden='true']",
    );
    await expect(gridLines).toHaveCount(1);

    // The oversized index watermark behind each sticky work card — matched by
    // its literal `text-[42vh]` class (unique in the codebase, see
    // work-section.tsx) rather than by its text content, which a project's
    // small mono ordinal and the "FEATURED — 03" counter also happen to share
    // (both are also `aria-hidden` two-digit strings, but are not the
    // watermark).
    const watermarks = page.locator('#work [class*="42vh"]');
    await expect(watermarks).toHaveCount(3);
    expect(await isHidden(watermarks)).toBe(true);
  });

  // -------------------------------------------------------------------------
  // 12. Keyboard tab order and focus visibility
  // -------------------------------------------------------------------------

  test("tabbing from the top reaches the nav then the page's links in DOM order, always with a visible focus ring", async ({
    page,
  }) => {
    // The full, exhaustive list of focusable elements on the page, in DOM
    // order (verified against every `<a href=` / `<button` in src/components).
    const expectedHrefs = [
      "#main", // skip link
      "#top", // nav monogram
      "#about",
      "#work",
      "#stack",
      "#contact", // nav CONTACT
      `mailto:${siteConfig.email}`, // "LET'S TALK"
      ...socialLinks.map((link) => link.href),
      "#top", // "BACK TO TOP"
    ];

    for (const expectedHref of expectedHrefs) {
      await page.keyboard.press("Tab");
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return null;
        const cs = getComputedStyle(el);
        return {
          href: el.getAttribute("href"),
          outlineStyle: cs.outlineStyle,
          outlineWidth: cs.outlineWidth,
        };
      });
      expect(info, `no active element while expecting ${expectedHref}`).not.toBeNull();
      expect(info!.href, `expected focus on ${expectedHref}`).toBe(expectedHref);
      // `:focus-visible { outline: 2px solid var(--color-accent) }` — the
      // hidden system cursor means this is the only visible focus affordance.
      expect(info!.outlineStyle, `${expectedHref} has no visible focus ring`).not.toBe(
        "none",
      );
      expect(Number.parseFloat(info!.outlineWidth)).toBeGreaterThan(0);
    }
  });

  // -------------------------------------------------------------------------
  // 13. Reduced motion (`calm` only)
  // -------------------------------------------------------------------------

  test("reduced motion: no preloader, no bespoke cursor/preview, native cursor restored, content settled without scrolling", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "calm", "reduced-motion only");

    await expect(page.getByTestId("preloader")).toHaveCount(0);
    await expect(page.getByTestId("cursor-ring")).toHaveCount(0);
    await expect(page.getByTestId("cursor-dot")).toHaveCount(0);
    await expect(page.getByTestId("preview-panel")).toHaveCount(0);

    // globals.css restores `cursor: auto` under `prefers-reduced-motion`
    // specifically so these visitors are not left with a hidden system
    // cursor and no bespoke replacement.
    const cursor = await page.locator("body").evaluate((el) => getComputedStyle(el).cursor);
    expect(cursor).not.toBe("none");

    // The Beyond headline's lines never left their resting position — no
    // scroll, no reveal to wait for. `>` twice: the clip-box wrapper is a
    // direct child of the `h2`, and `RevealLine`'s moving `Tag` is a direct
    // child of that wrapper; a plain descendant selector would also catch
    // `SegmentText`'s per-run spans nested a level deeper.
    const beyondLines = page.locator("#beyond h2 > span > span");
    await expect(beyondLines).toHaveCount(3);
    const transforms = await beyondLines.evaluateAll((elements) =>
      elements.map((el) => getComputedStyle(el).transform),
    );
    for (const transform of transforms) {
      expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(transform);
    }
  });

  // -------------------------------------------------------------------------
  // 14. Touch / coarse pointer (`mobile` only)
  // -------------------------------------------------------------------------

  test("coarse pointer: no bespoke cursor/preview, native cursor, social pills stay tappable", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "coarse-pointer only");

    await expect(page.getByTestId("cursor-ring")).toHaveCount(0);
    await expect(page.getByTestId("cursor-dot")).toHaveCount(0);
    await expect(page.getByTestId("preview-panel")).toHaveCount(0);

    const cursor = await page.locator("body").evaluate((el) => getComputedStyle(el).cursor);
    expect(cursor).not.toBe("none");

    await page.locator("#contact").scrollIntoViewIfNeeded();
    const pill = page.locator("#contact a", { hasText: socialLinks[0].label });
    const pointerEvents = await pill.evaluate((el) => getComputedStyle(el).pointerEvents);
    expect(pointerEvents).not.toBe("none");

    const box = await pill.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThan(0);
    expect(box!.height).toBeGreaterThan(0);
  });
});

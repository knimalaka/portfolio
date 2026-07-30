import { expect, test, type Page } from "@playwright/test";

/**
 * The source design is desktop-only (ARCHITECTURE.md "Responsive behaviour").
 * This suite proves the rebuild survives the widths that document calls out —
 * 320 / 375 / 414 / 768 / 1024 / 1280 — with no horizontal scroll and no
 * clipped or overlapping text, plus the specific fixes the doc lists.
 *
 * Every test sets its own viewport, so the suite is gated to `desktop`
 * (1280x800 Chromium, fine pointer) — running it again under `mobile` or
 * `calm` would just repeat the same assertions against sizes this file
 * overrides anyway.
 */
test.beforeEach(async ({}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop",
    "sets its own viewports via page.setViewportSize — desktop project only",
  );
});

// Serial, with a longer timeout: five tests each doing a cold `page.goto("/")`
// under Turbopack dev compilation would otherwise all fire in parallel and
// contend for the same dev-server compile, turning a few real seconds of
// first-hit latency into a `page.goto` timeout.
test.describe.configure({ mode: "serial", timeout: 90_000 });

/**
 * Widths named in ARCHITECTURE.md's "Responsive behaviour" section, plus 414
 * and 1024 which the task also asks to cover.
 *
 * A generous constant height (900px) is used everywhere in the width-only
 * checks below so the hero's `min-h-svh` binds exactly rather than being
 * forced taller by its own content — that box-model contract (item 8) is
 * independent of content-fit concerns. The two places where a short,
 * realistic device height actually matters — the sticky work cards and the
 * hero asterisk/meta collision — are exercised separately below at the
 * specific sizes ARCHITECTURE.md's fixes were written against (375x667,
 * 320x568), matching the task's own instructions for those checks.
 */
const WIDTHS = [320, 375, 414, 768, 1024, 1280] as const;
const GENEROUS_HEIGHT = 900;

/**
 * Waits out the preloader and then the rest of the entrance sequence.
 *
 * The preloader disappearing is not the same as the page being settled: the
 * nav's transition (.8s duration + .15s delay) and the hero's per-character
 * stagger (up to roughly 80 + 11*24 + 900 ≈ 1250ms after entrance starts)
 * both keep running after it is gone. Measuring geometry too early reads as a
 * "clipped" or "stuck" layout that is really just a race in the test.
 */
async function waitForEntrance(page: Page): Promise<void> {
  await expect(page.getByTestId("preloader")).toHaveCount(0, { timeout: 15_000 });
  await page.waitForTimeout(1500);
}

/**
 * Resizes and gives ResizeObserver/rAF-driven hooks (useScrollSkew,
 * useStickyStack, the dot-grid canvas) one settle beat before measuring.
 * A resize does not replay the preloader, so this is safe to call repeatedly
 * against a page that has already run `waitForEntrance` once.
 */
async function resize(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(250);
}

/** Representative text-bearing elements, spread across every band of the page. */
const TEXT_SELECTORS: readonly string[] = [
  "nav a", // monogram + nav links
  "#top h1 > span", // the three hero headline clip boxes (parallax lines)
  "#about h2 > span", // About's three RevealLine clip boxes
  "#about p",
  "#work header h2",
  "#work [data-preview] h3", // project titles
  "#work [data-preview] p", // project summaries
  "#beyond h2 > span", // Beyond Code's three RevealLine clip boxes
  "#beyond p",
  "#beyond h3", // discipline card titles
  'a[href^="mailto"] span.block', // the "LET'S TALK" mailto
  "#contact span",
];

test("no horizontal overflow, no clipped text, and correct svh height across widths", async ({
  page,
}) => {
  await page.goto("/");
  await waitForEntrance(page);

  for (const width of WIDTHS) {
    await test.step(`width=${width}`, async () => {
      await resize(page, width, GENEROUS_HEIGHT);

      // 1. The headline assertion: no horizontal scrollbar at all.
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        scrollWidth,
        `documentElement.scrollWidth (${scrollWidth}) exceeds clientWidth (${clientWidth}) at width=${width}`,
      ).toBeLessThanOrEqual(clientWidth);

      // 2. No element (other than the deliberately-wider marquee tracks, the
      // pointer-parallaxed hero headline, and the fixed hover preview panel)
      // extends past the right edge of the viewport.
      const offenders = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const bad: string[] = [];
        for (const el of Array.from(document.body.querySelectorAll<HTMLElement>("*"))) {
          // The belt is meant to be wider than the viewport; its parent's
          // `overflow-hidden` is what actually clips it (Marquee's root div).
          if (el.closest('[data-testid="marquee-track"]')) continue;
          // `position: fixed`, opacity 0 and pointer-events-none until hovered.
          if (el.closest('[data-testid="preview-panel"]')) continue;
          // Same category as the preview panel, just not named in the task:
          // the bespoke cursor (`custom-cursor.tsx`) is `position: fixed`,
          // starts at `opacity: 0` and is translated to wherever the *real*
          // mouse last was (`frame.pointerX/Y`). Playwright never moves an
          // actual mouse across these resizes, so it sits at whatever
          // coordinate was current when the hook first mounted (e.g. the
          // centre of the first, wider viewport) — a real user's OS-clamped
          // cursor can never be outside the current viewport, so this is a
          // test-environment artifact, not a layout bug.
          if (el.closest('[data-testid="cursor-ring"]')) continue;
          if (el.closest('[data-testid="cursor-dot"]')) continue;
          // The hero headline lines carry a pointer parallax translate and are
          // clipped by the hero's own `overflow-hidden`, not the viewport.
          if (el.closest("#top h1")) continue;

          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue; // not rendered
          if (rect.right > vw + 1) {
            const classes = Array.from(el.classList).slice(0, 3).join(".");
            bad.push(
              `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}.${classes} right=${rect.right.toFixed(1)} vw=${vw}`,
            );
          }
        }
        return bad;
      });
      expect(offenders, offenders.join("\n")).toEqual([]);

      // 3. No clipped text on a representative set of text-bearing elements.
      // `scrollWidth` reports the content's real width regardless of an
      // `overflow-hidden` ancestor, so this catches text that no longer fits
      // its box even where assertion 2 above was told to look away (the hero
      // headline's clip boxes are included here on purpose: a `transform`
      // does not affect `scrollWidth`, only the ancestor's cropping does).
      const clipped = await page.evaluate((selectors: readonly string[]) => {
        const bad: string[] = [];
        for (const selector of selectors) {
          for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
            if (el.closest('[data-testid="marquee-track"]')) continue;
            // ScrambleText's accessible twin (`sr-only`) is deliberately a
            // clipped 1x1 box carrying the full string in `nowrap` for a
            // screen reader; it is invisible and never meant to fit.
            if (el.classList.contains("sr-only")) continue;
            const cw = el.clientWidth;
            const sw = el.scrollWidth;
            if (cw === 0) continue; // not laid out
            if (sw > cw + 1) {
              const text = (el.textContent ?? "").trim().slice(0, 40);
              bad.push(`${selector} "${text}" scrollWidth=${sw} clientWidth=${cw}`);
            }
          }
        }
        return bad;
      }, TEXT_SELECTORS);
      expect(clipped, clipped.join("\n")).toEqual([]);

      // 8. Full-height boxes use `svh`, not `vh`: the hero's rendered height
      // must equal the viewport height exactly (border-box; see
      // ARCHITECTURE.md's "Box model" deviation). In a desktop browser `svh`
      // and `vh` are identical, so this is an exact match, not a range.
      const { heroHeight, viewportHeight } = await page.evaluate(() => ({
        heroHeight: document.querySelector("#top")?.getBoundingClientRect().height ?? -1,
        viewportHeight: window.innerHeight,
      }));
      expect(heroHeight, `hero height at width=${width}`).toBeCloseTo(viewportHeight, 0);

      // 5. Section header ordinals never break mid-label ("001 / ABOUT" etc.)
      // — the original design's bug was giving "004 / BEYOND CODE" 106px when
      // it needs 150px, splitting it across two lines. "One line" is derived
      // from the element's rendered height against its own computed
      // line-height, not against a hard-coded pixel count.
      const ordinals: readonly { id: string; expected: string }[] = [
        { id: "about", expected: "001 / ABOUT" },
        { id: "stack", expected: "003 / STACK" },
        { id: "beyond", expected: "004 / BEYOND CODE" },
        { id: "contact", expected: "005 / CONTACT" },
      ];
      for (const { id, expected } of ordinals) {
        const measurement = await page.evaluate(
          ({ id, expected }) => {
            const root = document.querySelector(`#${id}`);
            if (!root) return null;

            // The ordinal's real text is duplicated by ScrambleText's
            // sr-only twin, so match on exact own-text and exclude it —
            // otherwise the sr-only node (0x0, clipped) would be a false
            // "one line" pass.
            const candidates = Array.from(root.querySelectorAll<HTMLElement>("*")).filter(
              (el) => el.textContent?.trim() === expected && !el.classList.contains("sr-only"),
            );
            // The innermost match is the actually-rendered node: the one with
            // no other candidate nested inside it.
            const target = candidates.find(
              (el) => !candidates.some((other) => other !== el && el.contains(other)),
            );
            if (!target) return null;

            const rect = target.getBoundingClientRect();
            // `line-height: normal` (ARCHITECTURE.md's deliberate "Mono
            // leading" deviation) is one of the few CSS values whose resolved
            // value in `getComputedStyle` stays the keyword "normal" rather
            // than a used pixel length, so it cannot be read directly.
            // `font-size` is the stable proxy: `normal` resolves to roughly
            // 1.1-1.3x the font size for JetBrains Mono, so one line is
            // comfortably under 1.6x it, while two lines are always over 2x.
            const fontSize = parseFloat(getComputedStyle(target).fontSize);
            return { height: rect.height, fontSize };
          },
          { id, expected },
        );

        expect(measurement, `ordinal "${expected}" not found in #${id} at width=${width}`).not.toBeNull();
        if (measurement) {
          expect(
            measurement.height,
            `"${expected}" wrapped at width=${width}: height=${measurement.height} fontSize=${measurement.fontSize}`,
          ).toBeLessThanOrEqual(measurement.fontSize * 1.6);
        }
      }
    });
  }
});

test("nav stays on one row at 375px and wraps without dropping links at 320px", async ({
  page,
}) => {
  await page.goto("/");
  await waitForEntrance(page);

  // The monogram (13px bold) and the four links (12px regular) sit in
  // separate flex items aligned by `items-center`; their glyphs' line boxes
  // differ enough by font metrics alone to land a legitimate 1px apart even
  // on one visual row. A true wrap to a second row moves a link down by a
  // full row height (well over 20px), so a small tolerance tells the two
  // apart without asserting exact-pixel equality across mismatched type sizes.
  const ONE_ROW_TOLERANCE_PX = 4;

  // 375px: the design's own arithmetic (site-nav.tsx) holds one row down to
  // 360px, so 375 must still be a single line.
  await resize(page, 375, 812);
  const links375 = page.locator('nav[aria-label="Primary"] a');
  await expect(links375).toHaveCount(5); // monogram + ABOUT/WORK/STACK/CONTACT
  const tops375 = await links375.evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().top),
  );
  const spread375 = Math.max(...tops375) - Math.min(...tops375);
  expect(spread375, `nav link tops at 375px: ${tops375.join(",")}`).toBeLessThanOrEqual(
    ONE_ROW_TOLERANCE_PX,
  );

  // 320px: below the design's 337px floor, wrapping to two rows is allowed —
  // but every link must still be present, never dropped, and the bar itself
  // must not overflow the viewport.
  await resize(page, 320, 568);
  const links320 = page.locator('nav[aria-label="Primary"] a');
  await expect(links320).toHaveCount(5);
  const tops320 = await links320.evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().top),
  );
  const spread320 = Math.max(...tops320) - Math.min(...tops320);
  expect(
    spread320,
    `expected a wrap (>1 row) at 320px, got tops: ${tops320.join(",")}`,
  ).toBeGreaterThan(ONE_ROW_TOLERANCE_PX);

  const navRight = await page
    .locator('nav[aria-label="Primary"]')
    .evaluate((el) => el.getBoundingClientRect().right);
  expect(navRight).toBeLessThanOrEqual(321);
});

test("Beyond Code grid is a single column at 320px and multi-column at 1280px", async ({
  page,
}) => {
  await page.goto("/");
  await waitForEntrance(page);

  const grid = page.locator("#beyond .grid");
  const gutter = 24; // `px-gutter` token (ARCHITECTURE.md "Rhythm")

  await resize(page, 320, 568);
  const at320 = await grid.evaluate((el) => ({
    columns: getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length,
    width: el.getBoundingClientRect().width,
  }));
  expect(at320.columns, "grid-template-columns at 320px").toBe(1);
  // A bare `290px` track would overflow a 320px viewport; the column must
  // instead fit inside the section's own gutters.
  expect(at320.width).toBeLessThanOrEqual(320 - 2 * gutter + 1);

  await resize(page, 1280, 800);
  const columnsAt1280 = await grid.evaluate(
    (el) => getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length,
  );
  expect(columnsAt1280, "grid-template-columns at 1280px").toBeGreaterThan(1);
});

test("sticky work card content fits inside the card at small viewports", async ({ page }) => {
  await page.goto("/");
  await waitForEntrance(page);

  // The two device sizes ARCHITECTURE.md's `svh` fix targets: short viewports
  // where a toolbar eats into the visible height.
  const sizes = [
    { width: 375, height: 667 },
    { width: 320, height: 568 },
  ] as const;

  for (const size of sizes) {
    await test.step(`${size.width}x${size.height}`, async () => {
      await resize(page, size.width, size.height);

      const cards = page.locator("#work article");
      const count = await cards.count();
      expect(count).toBeGreaterThan(0);

      for (let i = 0; i < count; i++) {
        const card = cards.nth(i);
        const cardHeight = await card.evaluate((el) => el.getBoundingClientRect().height);
        const content = card.locator("[data-preview]");
        const contentHeight = await content.evaluate((el) => el.getBoundingClientRect().height);

        expect(
          contentHeight,
          `card ${i} content (${contentHeight}px) exceeds card (${cardHeight}px) at ${size.width}x${size.height}`,
        ).toBeLessThanOrEqual(cardHeight);
      }
    });
  }
});

test("hero asterisk and meta readout never overlap at 375px or 320px", async ({ page }) => {
  await page.goto("/");
  await waitForEntrance(page);

  const sizes = [
    { width: 375, height: 667 },
    { width: 320, height: 568 },
  ] as const;

  for (const size of sizes) {
    await test.step(`${size.width}x${size.height}`, async () => {
      await resize(page, size.width, size.height);

      const rects = await page.evaluate(() => {
        const header = document.querySelector("#top");
        if (!header) return null;
        // The asterisk: the header's only direct `aria-hidden` div child
        // (the dot-grid canvas is also `aria-hidden`, but a `<canvas>`, not a
        // `div`).
        const asterisk = header.querySelector(':scope > div[aria-hidden="true"]');
        // HeroMeta: the second `div` child of the header (canvas, asterisk
        // div, meta div, h1, footer div, in that order).
        const divs = Array.from(header.querySelectorAll(":scope > div"));
        const meta = divs[1] ?? null;
        if (!asterisk || !meta) return null;
        return {
          asterisk: asterisk.getBoundingClientRect().toJSON(),
          meta: meta.getBoundingClientRect().toJSON(),
        };
      });

      expect(rects, `could not locate asterisk/meta at ${size.width}x${size.height}`).not.toBeNull();
      if (!rects) return;

      const { asterisk, meta } = rects as {
        asterisk: DOMRect;
        meta: DOMRect;
      };

      const overlap = !(
        asterisk.right <= meta.left ||
        asterisk.left >= meta.right ||
        asterisk.bottom <= meta.top ||
        asterisk.top >= meta.bottom
      );

      expect(
        overlap,
        `asterisk ${JSON.stringify(asterisk)} overlaps meta ${JSON.stringify(meta)} at ${size.width}x${size.height}`,
      ).toBe(false);
    });
  }
});

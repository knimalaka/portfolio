import { expect, test, type Page } from "@playwright/test";

/**
 * Every effect under test is wired to the single loop in
 * `src/lib/motion/frame-provider.tsx`, which is gated on `!calm` per hook and
 * on a fine pointer for pointer-only effects. Reduced motion (`calm` project)
 * renders the finished state with no frame subscriptions at all, and asserting
 * "direction/rate/change" has nothing to measure there; `mobile` is a coarse,
 * touch pointer and the frame-provider's own `pointermove` handler explicitly
 * ignores touch input. Both would make every assertion here either vacuous or
 * a false failure, not a real one, so this file is scoped to `desktop`.
 */
test.beforeEach(async ({}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop",
    "motion.spec asserts on the live rAF loop and fine-pointer response, which only the desktop project exercises",
  );
});

/**
 * Every test here drives a real page against the Turbopack dev server and
 * measures live animation. Running them concurrently (Playwright's default)
 * has the workers fight over the same dev server's compile queue and each
 * other's CPU budget for rAF callbacks, which manifests as `page.goto`
 * timeouts that have nothing to do with the app. Serial execution is the
 * deliberate choice, not a workaround for a flaky test.
 */
// The dev server's own pacing under load has been observed to stretch an
// individual test from ~6s to ~29s (still passing) — see the file-level
// comment above. A bit of headroom over the 30s default keeps that from ever
// tipping into a spurious timeout.
test.describe.configure({ mode: "serial", timeout: 45_000 });

/**
 * The preloader's own timeline (src/components/organisms/preloader.tsx):
 * 1350ms counter + 200ms hold + 880ms teardown ~= 2.43s, before any dev-server
 * compile delay on the very first request. Generous on purpose.
 */
const PRELOADER_TIMEOUT_MS = 15_000;

/**
 * After the preloader unmounts, the nav's own transition is .8s with a .15s
 * delay (NAV_TRANSITION, site-nav.tsx) and the hero canvas fade is "1.4s linear
 * .3s" (GRID_TRANSITION, hero.tsx) — call it ~1.6s worst case, then a margin.
 */
const POST_ENTRANCE_SETTLE_MS = 1_600;

/** Loads the page and waits past the whole entrance sequence. */
async function waitForEntrance(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.getByTestId("preloader")).toHaveCount(0, {
    timeout: PRELOADER_TIMEOUT_MS,
  });
  await page.waitForTimeout(POST_ENTRANCE_SETTLE_MS);
}

/** Reads a 2D CSS transform's rotation/skew angle in degrees via atan2(b, a). */
function readAngleDeg(el: Element): number {
  const transform = getComputedStyle(el).transform;
  if (transform === "none") return 0;
  const m = new DOMMatrixReadOnly(transform);
  return Math.atan2(m.b, m.a) * (180 / Math.PI);
}

test.describe("preloader sequence", () => {
  test("counts up, locks scroll, then hands off to the nav and hero canvas", async ({
    page,
  }) => {
    await page.goto("/");

    const preloader = page.getByTestId("preloader");
    await expect(preloader).toBeVisible();

    // The counter's own div has no testid, but it's the only element in the
    // overlay whose entire text content is exactly three digits (000-100).
    // Sampled immediately, before any other check spends wall-clock time:
    // COUNT_DURATION_MS is a fixed 1350ms (preloader.tsx), so on a slow
    // dev-server hit the counter can already be pinned at "100" by the time a
    // later sample is taken, which would make "strictly increasing" flaky
    // through no fault of the app.
    const counter = preloader
      .locator("div")
      .filter({ hasText: /^\d{3}$/ });
    await expect(counter).toHaveCount(1);

    const first = await counter.textContent();
    expect(first).toMatch(/^\d{3}$/);

    // Zero-padded to 3 and strictly climbing (ease-out-cubic toward 100).
    // Polling (rather than one fixed wait then a single comparison) tolerates
    // whatever pace the dev server happens to be running the rAF loop at.
    await expect
      .poll(() => counter.textContent(), { timeout: 1_000 })
      .not.toBe(first);
    const second = await counter.textContent();
    expect(second).toMatch(/^\d{3}$/);
    expect(Number(second)).toBeGreaterThan(Number(first));

    // "fixed inset-0" — covers the viewport exactly (small tolerance for
    // sub-pixel layout rounding).
    const viewport = page.viewportSize();
    expect(viewport).not.toBeNull();
    const box = await preloader.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(viewport!.width - 2);
    expect(box!.height).toBeGreaterThanOrEqual(viewport!.height - 2);

    await expect
      .poll(() => page.evaluate(() => document.documentElement.style.overflow))
      .toBe("hidden");

    // The hero canvas fades in from 0 only once `hasEntered` flips, which is
    // still false while the preloader is up. Skipped if the counter above has
    // already pushed us close to the wipe — its own poll would have failed
    // first in that case, so reaching here means there's still time.
    const heroCanvasOpacity = await page
      .getByTestId("hero-canvas")
      .evaluate((el) => getComputedStyle(el).opacity);
    expect(heroCanvasOpacity).toBe("0");

    await expect(preloader).toHaveCount(0, { timeout: PRELOADER_TIMEOUT_MS });

    // Scrolling is released once the overlay tears down.
    await expect
      .poll(() => page.evaluate(() => document.documentElement.style.overflow))
      .toBe("");

    // The nav slides from translateY(-102%) (site-nav.tsx) to identity, .8s
    // after `hasEntered` flips (plus a .15s delay) — poll rather than assert
    // immediately.
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const nav = document.querySelector('nav[aria-label="Primary"]');
            return nav ? Math.round(nav.getBoundingClientRect().top) : null;
          }),
        { timeout: 5_000 },
      )
      .toBe(0);

    // The hero canvas settles at GRID_OPACITY = 0.55 (hero.tsx), on its own
    // 1.4s-linear-with-.3s-delay clock.
    await expect
      .poll(
        () =>
          page
            .getByTestId("hero-canvas")
            .evaluate((el) => Number(getComputedStyle(el).opacity)),
        { timeout: 5_000 },
      )
      .toBeCloseTo(0.55, 2);
  });
});

test("the shared requestAnimationFrame loop delivers frames at a plausible rate", async ({
  page,
}) => {
  await waitForEntrance(page);

  const frameCount = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let count = 0;
        const start = performance.now();
        const tick = () => {
          count++;
          if (performance.now() - start < 500) {
            requestAnimationFrame(tick);
          } else {
            resolve(count);
          }
        };
        requestAnimationFrame(tick);
      }),
  );

  // Anything meaningfully above zero over half a second proves the browser
  // (and by extension the app's one shared loop, which rides the same
  // primitive) is actually being pumped, not stalled.
  expect(frameCount).toBeGreaterThan(10);
});

test("the two stack marquees move continuously in opposite directions", async ({
  page,
}) => {
  await waitForEntrance(page);

  // src/content/stack.ts: row 0 is direction -1, row 1 is direction 1.
  const tracks = page.locator("#stack").getByTestId("marquee-track");
  await expect(tracks).toHaveCount(2);

  // DOMMatrixReadOnly only exists in the browser, so the transform string
  // must be decoded inside `evaluate`, not back in the Node-side test.
  const readTranslateX = (el: Element) => {
    const transform = getComputedStyle(el).transform;
    if (transform === "none") return 0;
    return new DOMMatrixReadOnly(transform).e;
  };

  /**
   * Sums small consecutive translateX steps instead of comparing one distant
   * before/after pair. `useMarquee` wraps the belt by exactly one copy's
   * width the moment it crosses a bound (`x <= -width` / `x > 0`,
   * use-marquee.ts); a single wide sampling window risks landing exactly on
   * that wrap and reading a real leftward crawl as a huge rightward jump.
   * Steps stay well under half a copy's width at these speeds, so a step that
   * doesn't is unwrapped rather than trusted.
   */
  async function accumulatedTranslateX(
    track: ReturnType<Page["locator"]>,
    durationMs: number,
    stepMs: number,
  ): Promise<number> {
    const width: number = await track.evaluate((el) => el.scrollWidth / 2 || 1);
    let total = 0;
    let previous: number = await track.evaluate(readTranslateX);
    const deadline = Date.now() + durationMs;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, stepMs));
      const current: number = await track.evaluate(readTranslateX);
      let step = current - previous;
      if (step > width / 2) step -= width;
      if (step < -width / 2) step += width;
      total += step;
      previous = current;
    }
    return total;
  }

  const [deltaRow0, deltaRow1] = await Promise.all([
    accumulatedTranslateX(tracks.nth(0), 300, 60),
    accumulatedTranslateX(tracks.nth(1), 300, 60),
  ]);

  // Both belts are moving at all (assert change, not a specific magnitude).
  expect(deltaRow0).not.toBe(0);
  expect(deltaRow1).not.toBe(0);
  // Row 0 (direction -1) travels leftward, row 1 (direction 1) rightward.
  expect(deltaRow0).toBeLessThan(0);
  expect(deltaRow1).toBeGreaterThan(0);
});

test("the hero dot-grid canvas paints and repaints near the pointer", async ({
  page,
}) => {
  await waitForEntrance(page);

  const canvas = page.getByTestId("hero-canvas");
  await expect(canvas).toBeVisible();

  const paintedPixels = await canvas.evaluate((el) => {
    const canvasEl = el as HTMLCanvasElement;
    const ctx = canvasEl.getContext("2d")!;
    const data = ctx.getImageData(0, 0, canvasEl.width, canvasEl.height).data;
    let nonZeroAlpha = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 0) nonZeroAlpha++;
    }
    return nonZeroAlpha;
  });
  // createGridPoints floors spacing at 26px, so a full-bleed hero canvas holds
  // on the order of a thousand points, each drawn as a >=1.6px square — a
  // conservative lower bound that only a genuinely blank canvas would miss.
  expect(paintedPixels).toBeGreaterThan(500);

  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  const { x, y, width, height } = box!;

  const targetPage = { x: x + width / 2, y: y + height / 2 };
  // INFLUENCE_RADIUS is 180 CSS px (src/lib/canvas/dot-grid.ts); the top-left
  // corner of a full-bleed hero is comfortably further than that from centre.
  const farPage = { x: x + 5, y: y + 5 };
  const targetLocal = { x: width / 2, y: height / 2 };

  async function accentPixelsNear(lx: number, ly: number): Promise<number> {
    return canvas.evaluate(
      (el, [px, py]: [number, number]) => {
        const canvasEl = el as HTMLCanvasElement;
        const ctx = canvasEl.getContext("2d")!;
        const dpr = canvasEl.width / canvasEl.clientWidth;
        const radiusCss = 70;
        const sx = Math.max(0, Math.round((px - radiusCss) * dpr));
        const sy = Math.max(0, Math.round((py - radiusCss) * dpr));
        const w = Math.min(canvasEl.width - sx, Math.round(radiusCss * 2 * dpr));
        const h = Math.min(canvasEl.height - sy, Math.round(radiusCss * 2 * dpr));
        if (w <= 0 || h <= 0) return 0;
        const data = ctx.getImageData(sx, sy, w, h).data;
        let accent = 0;
        // ACCENT_THRESHOLD recolours a dot to rgba(255,77,0,*) once its
        // pointer falloff exceeds 0.38; bone dots are rgba(232,230,225,*),
        // where R and G are nearly equal. A wide R-G gap only exists on an
        // accent-coloured dot, so it's a robust, colour-only discriminator.
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] > 0 && data[i] - data[i + 1] > 60) accent++;
        }
        return accent;
      },
      [lx, ly] as [number, number],
    );
  }

  await page.mouse.move(farPage.x, farPage.y);
  await page.waitForTimeout(150);
  const beforeCount = await accentPixelsNear(targetLocal.x, targetLocal.y);

  await page.mouse.move(targetPage.x, targetPage.y);
  await page.waitForTimeout(150);
  const afterCount = await accentPixelsNear(targetLocal.x, targetLocal.y);

  expect(afterCount).toBeGreaterThan(beforeCount);
});

test("sticky work cards recede monotonically as the next card arrives", async ({
  page,
}) => {
  await waitForEntrance(page);

  const cardArticles = page.locator("#work article");
  const cardCount = await cardArticles.count();
  expect(cardCount).toBeGreaterThan(1);

  // Design lines 640-652 / use-sticky-stack.ts: every card is sticky, pinned
  // to the top of the viewport.
  for (let i = 0; i < cardCount; i++) {
    const styles = await cardArticles.nth(i).evaluate((el) => {
      const s = getComputedStyle(el);
      return { position: s.position, top: s.top };
    });
    expect(styles.position).toBe("sticky");
    expect(styles.top).toBe("0px");
  }

  async function readCard0(): Promise<{ scale: number; opacity: number }> {
    return page.evaluate(() => {
      const inner = document.querySelectorAll('[data-testid="card-inner"]')[0];
      const dim = document.querySelectorAll('[data-testid="card-dim"]')[0];
      const transform = getComputedStyle(inner as Element).transform;
      const scale =
        transform === "none" ? 1 : new DOMMatrixReadOnly(transform).a;
      const opacity = Number(getComputedStyle(dim as Element).opacity);
      return { scale, opacity };
    });
  }

  // Place card 1 (the card covering card 0) at roughly the vertical midpoint
  // of the viewport, which the design's own progress formula
  // (1 - nextTop/viewportHeight) puts at p ~= 0.5 — comfortably inside the
  // open interval this test needs, away from the p=0/p=1 edges.
  const viewportHeight = page.viewportSize()!.height;
  const targetScroll = await page.evaluate((vh) => {
    const card1 = document
      .querySelectorAll('[data-testid="card-inner"]')[1]
      .closest("article")!;
    const card1DocTop = card1.getBoundingClientRect().top + window.scrollY;
    return card1DocTop - vh / 2;
  }, viewportHeight);

  await page.evaluate((y) => window.scrollTo(0, y), targetScroll);
  // One frame of the loop is enough to recompute and write the new style, but
  // dev-server frame pacing can hitch, so allow a little slack.
  await page.waitForTimeout(150);

  const midway = await readCard0();
  // Design: scale(1 - 0.08*p) and opacity(0.55*p) (use-sticky-stack.ts).
  expect(midway.scale).toBeGreaterThan(0.92);
  expect(midway.scale).toBeLessThan(1);
  expect(midway.opacity).toBeGreaterThan(0);
  expect(midway.opacity).toBeLessThan(0.55);

  // Scroll further toward card 1 fully pinning (p -> further into (0,1)) and
  // confirm the change is monotonic in the expected direction.
  await page.evaluate((vh) => window.scrollBy(0, vh * 0.3), viewportHeight);
  await page.waitForTimeout(150);

  const further = await readCard0();
  expect(further.scale).toBeLessThan(midway.scale);
  expect(further.opacity).toBeGreaterThan(midway.opacity);
});

test("the hero asterisk spins continuously and faster while scrolling", async ({
  page,
}) => {
  await waitForEntrance(page);

  const asterisk = page.getByTestId("hero-asterisk");
  await expect(asterisk).toBeVisible();

  const now = () => page.evaluate(() => performance.now());

  /**
   * Sums small consecutive rotation steps rather than one distant
   * before/after pair. `readAngleDeg` decodes the rotation via `atan2`, which
   * only ever returns a value in (-180, 180] — the design's angle keeps
   * accumulating past that with no ceiling (hero.tsx: `angle.current +=`,
   * never reset), so a long enough window reads as a huge negative jump the
   * instant the true angle crosses the +180/-180 seam. Each step here is kept
   * short enough that it can never itself approach that seam, and is
   * unwrapped if it does.
   */
  async function accumulatedRotation(
    durationMs: number,
    stepAction: () => Promise<void>,
  ): Promise<number> {
    let total = 0;
    let previous = await asterisk.evaluate(readAngleDeg);
    const deadline = Date.now() + durationMs;
    while (Date.now() < deadline) {
      await stepAction();
      const current = await asterisk.evaluate(readAngleDeg);
      let step = current - previous;
      if (step > 180) step -= 360;
      if (step <= -180) step += 360;
      total += step;
      previous = current;
    }
    return total;
  }

  // Idle: SPIN_IDLE_DEG is a flat 0.35deg/frame (hero.tsx).
  const idleStart = await now();
  const idleDelta = await accumulatedRotation(400, () =>
    new Promise((resolve) => setTimeout(resolve, 40)),
  );
  const idleEnd = await now();
  const idleRate = idleDelta / (idleEnd - idleStart);

  // Scrolling: keeps feeding real scroll deltas every frame for ~400ms so the
  // frame-provider's smoothed scrollVelocity (factor 0.12) stays elevated,
  // adding up to SPIN_PER_VELOCITY(0.25) * min(|v|, SPIN_BOOST_LIMIT=5) more
  // degrees per frame on top of the idle rate.
  const scrollStart = await now();
  const scrollDelta = await accumulatedRotation(400, () => page.mouse.wheel(0, 40));
  const scrollEnd = await now();
  const scrollRate = scrollDelta / (scrollEnd - scrollStart);

  expect(idleDelta).toBeGreaterThan(0);
  expect(scrollDelta).toBeGreaterThan(0);
  // Compare deg/ms rates rather than raw deltas, since the idle and scroll
  // sampling windows aren't guaranteed to be exactly the same length.
  expect(scrollRate).toBeGreaterThan(idleRate);
});

test("the About heading skews with scroll velocity and eases back at rest", async ({
  page,
}) => {
  await waitForEntrance(page);

  const heading = page.locator("#about h2");
  await heading.scrollIntoViewIfNeeded();
  // Let any velocity from the scrollIntoView settle before establishing a
  // clean baseline for the deliberate scroll below.
  await page.waitForTimeout(500);

  const skewDeg = () => heading.evaluate(readAngleDeg);

  const deadline = Date.now() + 350;
  while (Date.now() < deadline) {
    await page.mouse.wheel(0, 50);
  }
  const skewed = await skewDeg();

  // SKEW_LIMIT is +-4deg (use-scroll-skew.ts); a real flick produces a clearly
  // non-zero shear that never exceeds the clamp.
  expect(Math.abs(skewed)).toBeGreaterThan(0.05);
  expect(Math.abs(skewed)).toBeLessThanOrEqual(4.01);

  // The smoothed velocity decays toward 0 once scrolling stops, and the skew
  // eases with it.
  await expect.poll(skewDeg, { timeout: 3_000 }).toBeCloseTo(0, 1);
});

test("a section's reveal fires once and holds its settled position", async ({
  page,
}) => {
  await waitForEntrance(page);

  // RevealLine defaults to `distance="115%"` (BeyondSection passes none), so
  // before the reveal each line sits translated well below its clip box.
  const lines = page.locator("#beyond h2 .text-display-beyond");
  const lineCount = await lines.count();
  expect(lineCount).toBeGreaterThan(0);

  const readTranslateY = (el: Element) => {
    const transform = getComputedStyle(el).transform;
    if (transform === "none") return 0;
    return new DOMMatrixReadOnly(transform).f;
  };

  const beforeReveal = await lines.first().evaluate(readTranslateY);
  // Comfortably below its own box, well before RevealSection's threshold
  // (0.12) could plausibly have already fired for an off-screen section.
  expect(beforeReveal).toBeGreaterThan(10);

  await page.locator("#beyond").scrollIntoViewIfNeeded();

  await expect
    .poll(() => lines.first().evaluate(readTranslateY), { timeout: 3_000 })
    .toBeCloseTo(0, 1);

  // Reveals fire once and never re-hide: scroll away and back, then confirm
  // the line is still settled.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await page.locator("#beyond").scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);

  const afterRevisit = await lines.first().evaluate(readTranslateY);
  expect(afterRevisit).toBeCloseTo(0, 1);
});

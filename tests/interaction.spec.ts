import { expect, test, type Locator, type Page } from "@playwright/test";

import { siteConfig, socialLinks } from "../src/config/site";
import { projects } from "../src/content/projects";

/**
 * All of this is pointer-driven (bespoke cursor, magnetic buttons, hover
 * preview panel), so the whole file is gated to the `desktop` project — the
 * only one with a fine pointer and no reduced-motion override.
 */

/** Design lines 445-448: the ring's shape per cursor state. */
const RING_SHAPES = {
  default: { width: "36px", height: "36px", "background-color": "rgba(0, 0, 0, 0)" },
  link: { width: "62px", height: "62px", "background-color": "rgba(0, 0, 0, 0)" },
  view: { width: "86px", height: "36px", "background-color": "rgb(255, 77, 0)" },
  arrow: { width: "64px", height: "64px", "background-color": "rgb(255, 77, 0)" },
} as const;

/** Parses the leading `translate3d(x,y,z)` out of a follower's transform. */
function parseTranslate(transform: string): { x: number; y: number } {
  const match = transform.match(/translate3d\(([-\d.]+)px,\s*([-\d.]+)px/);
  if (!match) return { x: 0, y: 0 };
  return { x: Number.parseFloat(match[1]), y: Number.parseFloat(match[2]) };
}

async function readTranslate(locator: Locator): Promise<{ x: number; y: number }> {
  const transform = await locator.evaluate((el) => (el as HTMLElement).style.transform);
  return parseTranslate(transform);
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Reads a set of computed-style properties in one round trip (house style, see fidelity.spec.ts). */
async function computed(locator: Locator, props: readonly string[]): Promise<Record<string, string>> {
  return locator.evaluate((el, props) => {
    const cs = getComputedStyle(el as Element);
    const out: Record<string, string> = {};
    for (const prop of props) out[prop] = cs.getPropertyValue(prop);
    return out;
  }, props);
}

async function waitForEntrance(page: Page): Promise<void> {
  await page.goto("/");
  // First navigation also eats Turbopack's on-demand compile time.
  await expect(page.getByTestId("preloader")).toHaveCount(0, { timeout: 15_000 });
  // Preloader gone is NOT entrance finished: the hero's per-character stagger
  // and the nav's own transition continue for up to ~1.25s after the
  // preloader lifts (see task brief). Hovering during that window is not
  // representative of real usage.
  await page.waitForTimeout(1500);
}

/**
 * Scrolls until the given work card is pinned and uncovered. The cards are
 * sticky, so scrolling the section or card "into view" can land with a later
 * card already on top of the one wanted.
 */
async function scrollToCard(page: Page, index: number): Promise<void> {
  await page.locator("#work > header").evaluate((header, i) => {
    const firstCardTop = header.getBoundingClientRect().bottom + window.scrollY;
    window.scrollTo({ top: firstCardTop + i * window.innerHeight, behavior: "instant" });
  }, index);
}

test.describe("pointer interactions (desktop only)", () => {
  // Serialised deliberately: every test here drives the same single-page app
  // against a real dev server, and running them concurrently multiplies
  // Turbopack's compile/render load enough to time out `page.goto` itself —
  // a resource-contention artefact of the dev server, not of the app under
  // test (the sibling `fidelity.spec.ts` shows the same effect fully
  // parallel). One worker keeps the suite deterministic.
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "pointer-only behaviour");
    await waitForEntrance(page);
  });

  // -------------------------------------------------------------------------
  // 1. Bespoke cursor states
  // -------------------------------------------------------------------------

  test("cursor ring starts hidden, then reflects each hover zone's shape", async ({
    page,
  }) => {
    const ring = page.getByTestId("cursor-ring");
    const dot = page.getByTestId("cursor-dot");
    const label = page.getByTestId("cursor-label");

    // Parked and hidden until the first real pointer move (design lines 276/306).
    await expect(ring).toHaveCSS("opacity", "0");

    await page.mouse.move(500, 300);
    await expect.poll(() => ring.evaluate((el) => getComputedStyle(el).opacity)).toBe(
      "1",
    );

    // Default: nothing interactive under the pointer.
    await expect
      .poll(async () => computed(ring, ["width", "height", "background-color"]))
      .toEqual(RING_SHAPES.default);
    await expect.poll(() => dot.evaluate((el) => getComputedStyle(el).opacity)).toBe(
      "1",
    );

    // Ordinary link.
    await page.locator('nav a[href="#about"]').hover();
    await expect
      .poll(
        async () => computed(ring, ["width", "height", "background-color"]),
        { timeout: 2000 },
      )
      .toEqual(RING_SHAPES.link);
    await expect.poll(() => dot.evaluate((el) => getComputedStyle(el).opacity)).toBe(
      "1",
    );

    // Work card content block: `data-cursor="view"`.
    await scrollToCard(page, 0);
    await page.waitForTimeout(300); // let the sticky stack settle
    const card = page.locator('[data-cursor="view"]').first();
    await card.hover();
    await expect
      .poll(
        async () => computed(ring, ["width", "height", "background-color"]),
        { timeout: 2000 },
      )
      .toEqual(RING_SHAPES.view);
    await expect(label).toHaveText("VIEW");
    await expect.poll(() => dot.evaluate((el) => getComputedStyle(el).opacity)).toBe(
      "0",
    );

    // Footer background: `data-cursor="arrow"` on the landmark, hovering a
    // plain span (not a link) inside it.
    await page.locator("#contact").scrollIntoViewIfNeeded();
    const copyright = page.getByText(siteConfig.credits.copyright(new Date().getFullYear()), { exact: true });
    await copyright.hover();
    await expect
      .poll(
        async () => computed(ring, ["width", "height", "background-color"]),
        { timeout: 2000 },
      )
      .toEqual(RING_SHAPES.arrow);
    await expect(label).toHaveText("↗");
    await expect.poll(() => dot.evaluate((el) => getComputedStyle(el).opacity)).toBe(
      "0",
    );
  });

  // -------------------------------------------------------------------------
  // 2. Cursor follows the pointer
  // -------------------------------------------------------------------------

  test("ring and dot converge toward the pointer, dot faster than ring", async ({
    page,
  }) => {
    const ring = page.getByTestId("cursor-ring");
    const dot = page.getByTestId("cursor-dot");

    // Seed both followers at a known point (design line 290: the first frame
    // adopts the pointer position rather than easing to it).
    await page.mouse.move(200, 200);
    await page.waitForTimeout(100);

    const target = { x: 1000, y: 650 };
    await page.mouse.move(target.x, target.y);

    const d0 = distance(await readTranslate(ring), target);
    await page.waitForTimeout(120);
    const d1 = distance(await readTranslate(ring), target);
    await page.waitForTimeout(300);
    const d2 = distance(await readTranslate(ring), target);

    // RING_LERP = 0.18 per frame: strictly shrinking, and well converged by
    // ~400ms (well over 20 frames).
    expect(d1).toBeLessThan(d0);
    expect(d2).toBeLessThan(d1);
    expect(d2).toBeLessThan(15);

    // DOT_LERP = 0.5 vs RING_LERP = 0.18: the dot must have closed in faster.
    const dotDistance = distance(await readTranslate(dot), target);
    expect(dotDistance).toBeLessThan(d2);
  });

  // -------------------------------------------------------------------------
  // 3. Hover preview panel
  // -------------------------------------------------------------------------

  test("hover preview panel shows the hovered project and paints its scene", async ({
    page,
  }) => {
    const panel = page.getByTestId("preview-panel");

    await expect
      .poll(() => panel.evaluate((el) => Number.parseFloat(getComputedStyle(el).opacity)))
      .toBeLessThan(0.05);

    await scrollToCard(page, 0);
    await page.waitForTimeout(300);

    for (const [index, project] of projects.entries()) {
      await scrollToCard(page, index);
      const card = page.locator(`[data-preview="${project.preview.kind}"]`);
      await card.hover();

      await expect
        .poll(
          () => panel.evaluate((el) => Number.parseFloat(getComputedStyle(el).opacity)),
          { timeout: 3000 },
        )
        .toBeGreaterThan(0.5);

      await expect(panel.locator("span")).toHaveText(project.preview.label);

      // The canvas must have painted something beyond its flat #0b0b0b fill.
      await expect
        .poll(
          () =>
            panel.locator("canvas").evaluate((canvas) => {
              const el = canvas as HTMLCanvasElement;
              const ctx = el.getContext("2d")!;
              const data = ctx.getImageData(0, 0, el.width, el.height).data;
              for (let i = 0; i < data.length; i += 4) {
                if (data[i] !== 0x0b || data[i + 1] !== 0x0b || data[i + 2] !== 0x0b) {
                  return true;
                }
              }
              return false;
            }),
          { timeout: 2000 },
        )
        .toBe(true);
    }

    // Moving off every card fades the panel back toward 0.
    await page.mouse.move(20, 20);
    await expect
      .poll(
        () => panel.evaluate((el) => Number.parseFloat(getComputedStyle(el).opacity)),
        { timeout: 3000 },
      )
      .toBeLessThan(0.3);
  });

  test("hover preview panel stays clear of the right edge of the viewport", async ({
    page,
  }) => {
    const panel = page.getByTestId("preview-panel");
    const viewport = page.viewportSize();
    expect(viewport).not.toBeNull();
    const rightLimit = viewport!.width - 356; // RIGHT_MARGIN, design lines 671-679

    await scrollToCard(page, 0);
    await page.waitForTimeout(300);

    const card = page.locator('[data-cursor="view"]').first();
    const box = await card.boundingBox();
    expect(box).not.toBeNull();

    await card.hover();
    // Push the raw pointer to the card's right-hand edge so the panel's
    // unclamped target (pointerX + 26) would overshoot the viewport.
    await page.mouse.move(box!.x + box!.width - 5, box!.y + box!.height / 2);

    await expect
      .poll(
        () =>
          panel.evaluate((el) => {
            const match = getComputedStyle(el)
              .transform.match(/matrix\(([^,]+,\s*){4}([-\d.]+),/);
            return match ? Number.parseFloat(match[2]) : NaN;
          }),
        { timeout: 3000 },
      )
      .toBeLessThanOrEqual(rightLimit + 1);
  });

  // -------------------------------------------------------------------------
  // 4. Nav smooth scroll
  // -------------------------------------------------------------------------

  test("nav links scroll their section flush to the top of the viewport", async ({
    page,
  }) => {
    // The last three sections have enough following content to reach a flush
    // top; the footer is the last element on the page, so its own top can
    // never physically clear the viewport (the browser clamps `scrollTo` to
    // `scrollHeight - innerHeight`) — that section is checked separately below
    // against the achievable maximum instead of an unreachable flush top.
    for (const id of ["about", "work", "stack"]) {
      await page.locator(`nav a[href="#${id}"]`).click();
      await expect
        .poll(
          () => page.locator(`#${id}`).evaluate((el) => el.getBoundingClientRect().top),
          { timeout: 5000 },
        )
        .toBeGreaterThanOrEqual(-3);
      await expect
        .poll(() =>
          page.locator(`#${id}`).evaluate((el) => el.getBoundingClientRect().top),
        )
        .toBeLessThanOrEqual(3);
    }

    await page.locator('nav a[href="#contact"]').click();
    const maxScroll = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    );
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
      .toBeGreaterThanOrEqual(maxScroll - 1);

    // The monogram returns to the top of the page.
    await page.locator('nav a[href="#top"]').click();
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
      .toBeLessThan(3);

    // Scroll away, then "BACK TO TOP" returns as well.
    await page.locator('nav a[href="#contact"]').click();
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
      .toBeGreaterThan(200);

    await page.getByRole("link", { name: /back to top/i }).click();
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
      .toBeLessThan(3);
  });

  // -------------------------------------------------------------------------
  // 5. Magnetic social buttons
  // -------------------------------------------------------------------------

  test("social pills lean toward a nearby pointer and relax when it leaves", async ({
    page,
  }) => {
    await page.locator("#contact").scrollIntoViewIfNeeded();

    const pill = page.locator("#contact a", { hasText: socialLinks[0].label });
    const box = await pill.boundingBox();
    expect(box).not.toBeNull();
    const center = { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 };

    // Well inside the 130px attraction radius (design line 8 of use-magnetic.ts).
    await page.mouse.move(center.x + 60, center.y);
    await expect
      .poll(
        async () => {
          const t = await readTranslate(pill);
          return Math.abs(t.x) + Math.abs(t.y);
        },
        { timeout: 2000 },
      )
      .toBeGreaterThan(3);

    // Far outside the radius: the spring returns it to rest. The top-left
    // corner is far from every social pill regardless of viewport size.
    await page.mouse.move(10, 10);
    await expect
      .poll(
        async () => {
          const t = await readTranslate(pill);
          return Math.abs(t.x) + Math.abs(t.y);
        },
        { timeout: 5000 },
      )
      .toBeLessThan(0.5);
  });

  test("social pills never overlap, wherever the pointer sits among them", async ({
    page,
  }) => {
    await page.locator("#contact").scrollIntoViewIfNeeded();

    const pills = page.locator("#contact .flex.flex-wrap.gap-3 a");
    const rects = () =>
      pills.evaluateAll((els) =>
        els.map((el) => {
          const { left, right, top, bottom } = el.getBoundingClientRect();
          return { left, right, top, bottom };
        }),
      );
    const rest = await rects();
    const y = (rest[0].top + rest[0].bottom) / 2;

    for (let x = rest[0].left; x <= rest[rest.length - 1].right; x += 20) {
      await page.mouse.move(x, y + 15);
      // Sampled while the springs are still moving, not only once settled.
      for (let sample = 0; sample < 3; sample++) {
        const now = await rects();
        for (let i = 1; i < now.length; i++) {
          expect(now[i].left, `pointer at x=${x}`).toBeGreaterThan(now[i - 1].right);
        }
        await page.waitForTimeout(40);
      }
    }
  });

  // -------------------------------------------------------------------------
  // 6. "LET'S TALK" fill
  // -------------------------------------------------------------------------

  test("the talk link's accent fill opens on hover and on keyboard focus", async ({
    page,
  }) => {
    await page.locator("#contact").scrollIntoViewIfNeeded();
    // `.group` is `TalkLink`'s own class, distinguishing it from the EMAIL
    // pill, which shares the same `mailto:` href.
    const talkLink = page.locator(`#contact a.group[href="mailto:${siteConfig.email}"]`);
    const overlay = talkLink.locator("> span[aria-hidden='true']");

    // Rest: fully clipped from the top (inset(100% ...)).
    const rest = await overlay.evaluate((el) => getComputedStyle(el).clipPath);
    expect(rest).toContain("100%");

    // Hover opens it.
    await talkLink.hover();
    await expect
      .poll(() => overlay.evaluate((el) => getComputedStyle(el).clipPath))
      .not.toContain("100%");

    // Move away, then focus it by keyboard — must also open, not just on hover.
    await page.mouse.move(10, 10);
    await expect
      .poll(() => overlay.evaluate((el) => getComputedStyle(el).clipPath))
      .toContain("100%");

    await talkLink.focus();
    await expect
      .poll(() => overlay.evaluate((el) => getComputedStyle(el).clipPath))
      .not.toContain("100%");
  });

  // -------------------------------------------------------------------------
  // 7. Social link destinations
  // -------------------------------------------------------------------------

  test("social links point at the real destinations with correct target/rel", async ({
    page,
  }) => {
    await page.locator("#contact").scrollIntoViewIfNeeded();

    for (const link of socialLinks) {
      const anchor = page.locator("#contact a", { hasText: link.label });
      await expect(anchor).toHaveAttribute("href", link.href);

      if (link.external) {
        await expect(anchor).toHaveAttribute("target", "_blank");
        const rel = await anchor.getAttribute("rel");
        expect(rel).toContain("noreferrer");
      } else {
        await expect(anchor).not.toHaveAttribute("target", "_blank");
      }
    }

    // The concrete destinations the design brief asked to pin down.
    await expect(page.locator("#contact a", { hasText: "EMAIL" })).toHaveAttribute(
      "href",
      "mailto:kavinda@kavindanimalaka.com",
    );
    await expect(page.locator("#contact a", { hasText: "LINKEDIN" })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/kavinda-nimalaka",
    );
    await expect(page.locator("#contact a", { hasText: "GITHUB" })).toHaveAttribute(
      "href",
      "https://github.com/knimalaka",
    );
  });
});

test("the copyright year and monogram follow the visitor's clock, not the build", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.clock.setFixedTime(new Date("2031-06-15T12:00:00Z"));
  await page.goto("/");

  await expect(page.locator("#contact")).toContainText(siteConfig.credits.copyright(2031));
  await expect(page.locator('nav a[href="#top"]')).toContainText("KN©31");
  expect(errors.filter((text) => /hydrat/i.test(text))).toEqual([]);
});

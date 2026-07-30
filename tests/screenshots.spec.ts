import { expect, test, type Page } from "@playwright/test";

/**
 * Visual capture, not assertion.
 *
 * Deliberately viewport-sized rather than full-page: the work section is three
 * stacked `position: sticky` cards and the navigation is fixed, and full-page
 * capture resolves both at their final scroll position, which is not what a
 * visitor ever sees.
 *
 * Run with:  npx playwright test tests/screenshots.spec.ts
 * Output in: test-results/screens/
 */

const DIR = "test-results/screens";

async function settle(page: Page) {
  // Let the frame loop paint a few times so the canvas, marquees and cursor are
  // in a representative state rather than mid-initialisation.
  await page.waitForTimeout(600);
}

async function scrollTo(page: Page, selector: string, offset = 0) {
  await page.evaluate(
    ([sel, off]) => {
      const element = document.querySelector(sel as string);
      if (!element) throw new Error(`No element for ${sel}`);
      const top = element.getBoundingClientRect().top + window.scrollY + (off as number);
      window.scrollTo({ top, behavior: "instant" });
    },
    [selector, offset] as const,
  );
  await settle(page);
}

test("capture the page", async ({ page }, testInfo) => {
  const tag = testInfo.project.name;
  const shot = (name: string) =>
    page.screenshot({ path: `${DIR}/${tag}-${name}.png` });

  await page.goto("/");

  // The intro only exists for the two motion-enabled profiles.
  if (tag !== "calm") {
    await page.waitForTimeout(700);
    await shot("01-preloader");
  }

  await expect(page.getByTestId("preloader")).toHaveCount(0, { timeout: 10_000 });
  // The headline's per-character stagger continues for up to ~80 + 11*24 + 900
  // = ~1.25s after entrance starts, well past the generic `settle()` wait —
  // capturing any earlier catches a character still sliding into place.
  await page.waitForTimeout(1400);
  await shot("02-hero");

  await scrollTo(page, "#about");
  await shot("03-about");

  await scrollTo(page, "#work");
  await shot("04-work-header");

  const cards = page.locator("#work article");
  await cards.nth(0).scrollIntoViewIfNeeded();
  await settle(page);
  await shot("05-work-card-1");

  // Two thirds of a viewport past card 2's top: card 1 is mid-stack, so its
  // scale-down and dim overlay are both partly applied.
  await scrollTo(page, "#work article:nth-of-type(2)", -Math.round(0.35 * 800));
  await shot("06-work-stacking");

  await cards.nth(2).scrollIntoViewIfNeeded();
  await settle(page);
  await shot("07-work-card-3");

  await scrollTo(page, "#stack");
  await shot("08-stack");

  await scrollTo(page, "#beyond");
  await shot("09-beyond");

  await scrollTo(page, "#contact");
  await shot("10-contact");

  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await settle(page);
  await shot("11-footer");
});

import { expect, test, type Locator } from "@playwright/test";

import { disciplines } from "../src/content/disciplines";
import { projects } from "../src/content/projects";
import { stackRows } from "../src/content/stack";

/**
 * Locks in the design's rendered values (colour, type scale, mono leading,
 * font families, outline stroke, box model and geometry) against the token
 * table in `src/app/globals.css`, so a refactor cannot silently drift away
 * from the design without a test failing.
 *
 * Viewport-pinned: every expected number below is only true at exactly
 * 1280px (the `vw` terms in the fluid clamps resolve differently at any other
 * width), so this file is gated to the `desktop` project and pins the
 * viewport itself rather than trusting the project config to keep it there.
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Reads a set of computed-style properties off an element in one round trip. */
async function computed(
  locator: Locator,
  props: readonly string[],
): Promise<Record<string, string>> {
  return locator.evaluate((el, props) => {
    const cs = getComputedStyle(el as Element);
    const out: Record<string, string> = {};
    for (const prop of props) out[prop] = cs.getPropertyValue(prop);
    return out;
  }, props);
}

/**
 * Asserts a `px` computed value is within `tolerance` of `expected`.
 *
 * A tolerance is unavoidable here, not a loophole: the fluid clamp() tokens
 * resolve against `vw`, which the design note documents as sub-pixel-rounded
 * against the *including-scrollbar* viewport width (see task brief). 0.5px is
 * that documented allowance; callers computing a derived value (line-height =
 * font-size * ratio) pass a slightly larger tolerance since rounding error in
 * the font-size compounds through the multiplication.
 */
function expectPx(actual: string, expected: number, tolerance = 0.5) {
  const value = Number.parseFloat(actual);
  expect(value, `expected ~${expected}px, got ${actual}`).toBeGreaterThanOrEqual(
    expected - tolerance,
  );
  expect(value, `expected ~${expected}px, got ${actual}`).toBeLessThanOrEqual(
    expected + tolerance,
  );
}

test.describe("design fidelity", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    // Every expected value in this file was hand-derived at exactly 1280px;
    // `mobile` and `calm` render a different layout entirely, so this spec
    // does not apply to them.
    test.skip(testInfo.project.name !== "desktop", "viewport-pinned");

    // Pinned explicitly rather than trusted from playwright.config.ts, per
    // the task brief — this spec must not silently start passing/failing
    // because someone edited the desktop project's viewport for an unrelated
    // reason.
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto("/");

    // The preloader locks the page for ~1.35s counter + 0.2s hold + 0.88s
    // wipe. First navigation in the file also eats Turbopack's on-demand
    // compile time, hence the generous timeout.
    await expect(page.getByTestId("preloader")).toHaveCount(0, {
      timeout: 15_000,
    });

    // Preloader gone is NOT entrance finished: the hero's per-character
    // stagger continues for up to ~80 + 11*24 + 900 ≈ 1250ms after the
    // preloader lifts, and the nav's transition trails it too. None of the
    // values asserted below are themselves animated (font-size, colour,
    // stroke-width, padding are static CSS, not transform/opacity), but we
    // wait anyway so every test in this file observes the fully-settled DOM
    // rather than a mid-hydration one.
    await page.waitForTimeout(1700);
  });

  // -------------------------------------------------------------------------
  // 1. Palette
  // -------------------------------------------------------------------------

  test("palette: body ink/bone, Beyond Code inverts, accent/muted/dim roles", async ({
    page,
  }) => {
    const body = await computed(page.locator("body"), [
      "background-color",
      "color",
    ]);
    expect(body["background-color"]).toBe("rgb(10, 10, 10)"); // --color-ink
    expect(body["color"]).toBe("rgb(232, 230, 225)"); // --color-bone

    const beyond = await computed(page.locator("#beyond"), [
      "background-color",
      "color",
    ]);
    expect(beyond["background-color"]).toBe("rgb(232, 230, 225)"); // --color-bone
    expect(beyond["color"]).toBe("rgb(10, 10, 10)"); // --color-ink

    // Section ordinal accent — the "001 / ABOUT" and "004 / BEYOND CODE"
    // labels are the only `.font-mono.text-accent` elements in each section
    // (the About heading's "AI" accent word and the Beyond "." accent glyph
    // are Space Grotesk / display type, not mono, so this combinator isolates
    // the ordinal specifically).
    const aboutOrdinal = await computed(
      page.locator("#about span.font-mono.text-accent"),
      ["color"],
    );
    expect(aboutOrdinal["color"]).toBe("rgb(255, 77, 0)"); // --color-accent

    const beyondOrdinal = await computed(
      page.locator("#beyond span.font-mono.text-accent"),
      ["color"],
    );
    expect(beyondOrdinal["color"]).toBe("rgb(255, 77, 0)");

    // Muted on nav links (the non-accent "ABOUT" link; "CONTACT" is
    // deliberately accented as the standing call to action, so it is not a
    // representative sample).
    const navAbout = await computed(
      page.locator('nav[aria-label="Primary"] a[href="#about"]'),
      ["color"],
    );
    expect(navAbout["color"]).toBe("rgb(138, 135, 127)"); // --color-muted

    // Muted-strong on a project summary.
    const summary = await computed(
      page.locator("#work p.text-muted-strong").first(),
      ["color"],
    );
    expect(summary["color"]).toBe("rgb(165, 162, 154)"); // --color-muted-strong

    // Dim-strong on discipline body copy.
    const disciplineBody = await computed(
      page.locator("#beyond p.text-dim-strong").first(),
      ["color"],
    );
    expect(disciplineBody["color"]).toBe("rgb(63, 61, 56)"); // --color-dim-strong
  });

  // -------------------------------------------------------------------------
  // 2. Type scale (font-size + line-height)
  // -------------------------------------------------------------------------

  test("type scale: fluid clamps resolve to their 1280px value with paired leading", async ({
    page,
  }) => {
    // Hero headline — three lines, all on `text-display-hero` regardless of
    // fill. clamp(46,12.5vw,215) -> 12.5vw of 1280 = 160px; lh 0.9 -> 144px.
    const heroLines = page.locator("header#top h1 span.text-display-hero");
    await expect(heroLines).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const style = await computed(heroLines.nth(i), ["font-size", "line-height"]);
      expectPx(style["font-size"], 160);
      expectPx(style["line-height"], 144, 1);
    }

    // "WORK" heading. clamp(64,11vw,190) -> 11vw of 1280 = 140.8px; lh 0.9.
    const work = await computed(page.locator("#work h2"), [
      "font-size",
      "line-height",
    ]);
    expectPx(work["font-size"], 140.8);
    expectPx(work["line-height"], 126.72, 1);

    // A project title. clamp(48,8.5vw,150) -> 8.5vw of 1280 = 108.8px; lh 0.92.
    const projectTitle = await computed(page.locator("#work h3").first(), [
      "font-size",
      "line-height",
    ]);
    expectPx(projectTitle["font-size"], 108.8);
    expectPx(projectTitle["line-height"], 100.096, 1);

    // The About heading. clamp(30,4.4vw,68) -> 4.4vw of 1280 = 56.32px; lh 1.12.
    const about = await computed(page.locator("#about h2"), [
      "font-size",
      "line-height",
    ]);
    expectPx(about["font-size"], 56.32);
    expectPx(about["line-height"], 63.0784, 1);

    // A project summary. clamp(15,1.2vw,18) -> 1.2vw of 1280 = 15.36px; lh 1.6.
    const summary = await computed(
      page.locator("#work p.text-muted-strong").first(),
      ["font-size", "line-height"],
    );
    expectPx(summary["font-size"], 15.36);
    expectPx(summary["line-height"], 24.576, 1);

    // Beyond headline — three lines. clamp(52,9vw,160) -> 9vw of 1280 =
    // 115.2px; lh 0.9.
    const beyondLines = page.locator("#beyond h2 span.text-display-beyond");
    await expect(beyondLines).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const style = await computed(beyondLines.nth(i), [
        "font-size",
        "line-height",
      ]);
      expectPx(style["font-size"], 115.2);
      expectPx(style["line-height"], 103.68, 1);
    }

    // "LET'S TALK". clamp(58,13.5vw,230) -> 13.5vw of 1280 = 172.8px; lh 0.95.
    const talk = await computed(
      page.locator("#contact span.text-display-talk").first(),
      ["font-size", "line-height"],
    );
    expectPx(talk["font-size"], 172.8);
    expectPx(talk["line-height"], 164.16, 1);

    // A discipline heading. clamp(36,3.2vw,56) -> 3.2vw of 1280 = 40.96px.
    // Deliberately `normal`, not a ratio (ARCHITECTURE.md's Anton-metrics fix)
    // — a ratio here would be a regression, not an improvement.
    const disciplineHeading = await computed(page.locator("#beyond h3").first(), [
      "font-size",
      "line-height",
    ]);
    expectPx(disciplineHeading["font-size"], 40.96);
    expect(disciplineHeading["line-height"]).toBe("normal");

    // Both marquee sizes. sm: clamp(44,6.5vw,110) -> 6.5vw of 1280 = 83.2px,
    // lh 1.1. lg: clamp(64,10vw,180) -> 10vw of 1280 = 128px, lh 1.05.
    const marqueeSm = await computed(
      page.locator("#stack [data-testid='marquee-track']").first(),
      ["font-size", "line-height"],
    );
    expectPx(marqueeSm["font-size"], 83.2);
    expectPx(marqueeSm["line-height"], 91.52, 1);

    const marqueeLg = await computed(
      page.locator("#contact [data-testid='marquee-track']"),
      ["font-size", "line-height"],
    );
    expectPx(marqueeLg["font-size"], 128);
    expectPx(marqueeLg["line-height"], 134.4, 1);
  });

  // -------------------------------------------------------------------------
  // 3. Mono chrome leading
  // -------------------------------------------------------------------------

  test("mono chrome: fixed steps compute line-height normal, not Tailwind's 1.5 default", async ({
    page,
  }) => {
    // Nav link, 12px (--text-mono-sm).
    const navLink = await computed(
      page.locator('nav[aria-label="Primary"] a[href="#about"]'),
      ["font-size", "line-height"],
    );
    expect(navLink["font-size"]).toBe("12px");
    expect(navLink["line-height"]).toBe("normal");

    // A tech tag, 11px (--text-mono-xs).
    const tag = await computed(
      page.locator("#work span.text-mono-xs").first(),
      ["font-size", "line-height"],
    );
    expect(tag["font-size"]).toBe("11px");
    expect(tag["line-height"]).toBe("normal");

    // The footer rule, 11px (--text-mono-xs).
    const footerRule = await computed(
      page.locator("footer#contact > div.text-mono-xs"),
      ["font-size", "line-height"],
    );
    expect(footerRule["font-size"]).toBe("11px");
    expect(footerRule["line-height"]).toBe("normal");
  });

  // -------------------------------------------------------------------------
  // 4. Font families
  // -------------------------------------------------------------------------

  test("font families resolve to the three self-hosted faces", async ({
    page,
  }) => {
    // next/font appends its own `... Fallback` face after the real one, so
    // match a substring rather than the full computed font stack.
    const hero = await computed(page.locator("header#top h1"), ["font-family"]);
    expect(hero["font-family"]).toMatch(/Anton/);

    const body = await computed(page.locator("body"), ["font-family"]);
    expect(body["font-family"]).toMatch(/Space Grotesk/);

    const navLink = await computed(
      page.locator('nav[aria-label="Primary"] a[href="#about"]'),
      ["font-family"],
    );
    expect(navLink["font-family"]).toMatch(/JetBrains Mono/);
  });

  // -------------------------------------------------------------------------
  // 5. Outline type
  // -------------------------------------------------------------------------

  test("outline type: hollow display type at 1.5px, marquee override at 1px", async ({
    page,
  }) => {
    // Second hero line ("ENGINEER") is the outline-fill line.
    const heroOutline = await computed(
      page.locator("header#top h1 span.text-display-hero.text-outline"),
      ["-webkit-text-stroke-width", "color"],
    );
    expect(heroOutline["-webkit-text-stroke-width"]).toBe("1.5px");
    expect(heroOutline["color"]).toBe("rgba(0, 0, 0, 0)");

    // "WORK" heading.
    const work = await computed(page.locator("#work h2"), [
      "-webkit-text-stroke-width",
      "color",
    ]);
    expect(work["-webkit-text-stroke-width"]).toBe("1.5px");
    expect(work["color"]).toBe("rgba(0, 0, 0, 0)");

    // "LET'S TALK" — the base (hollow) copy, not the accent overlay that
    // wipes up on hover.
    const talk = await computed(
      page.locator("#contact span.text-display-talk.text-outline"),
      ["-webkit-text-stroke-width", "color"],
    );
    expect(talk["-webkit-text-stroke-width"]).toBe("1.5px");
    expect(talk["color"]).toBe("rgba(0, 0, 0, 0)");

    // The outline marquee row (`stackRows[1]`, fill: "outline") overrides to
    // a 1px hairline via `[--outline-width:1px]`.
    const marqueeOutline = await computed(
      page.locator("#stack [data-testid='marquee-track'] .text-outline").first(),
      ["-webkit-text-stroke-width"],
    );
    expect(marqueeOutline["-webkit-text-stroke-width"]).toBe("1px");
  });

  // -------------------------------------------------------------------------
  // 6 & 7. Box model
  // -------------------------------------------------------------------------

  test("box model: hero is exactly one viewport, discipline card is exactly 420px", async ({
    page,
  }) => {
    // Hero: `min-height:100svh` in border-box. At an 800px viewport with no
    // dynamic browser chrome, svh === the pinned viewport height exactly —
    // the deliberate deviation from the source design's content-box 100vh +
    // 118px documented in ARCHITECTURE.md.
    const hero = await page.locator("header#top").boundingBox();
    expect(hero).not.toBeNull();
    expect(hero!.height).toBeGreaterThanOrEqual(799);
    expect(hero!.height).toBeLessThanOrEqual(801);

    // Discipline card: `min-height:420px` + `p-7` (28px) in border-box, so
    // the total is exactly 420px, not the content-box-derived 476px.
    const card = await page.locator("#beyond article").first().boundingBox();
    expect(card).not.toBeNull();
    expect(card!.height).toBeGreaterThanOrEqual(419);
    expect(card!.height).toBeLessThanOrEqual(421);

    // Sticky work cards: `position:sticky; top:0`, one viewport tall.
    const firstCard = page.locator("#work article").first();
    const stickyStyle = await computed(firstCard, ["position", "top"]);
    expect(stickyStyle["position"]).toBe("sticky");
    expect(stickyStyle["top"]).toBe("0px");
    const cardBox = await firstCard.boundingBox();
    expect(cardBox).not.toBeNull();
    expect(cardBox!.height).toBeGreaterThanOrEqual(799);
    expect(cardBox!.height).toBeLessThanOrEqual(801);
  });

  // -------------------------------------------------------------------------
  // 8. Geometry
  // -------------------------------------------------------------------------

  test("geometry: tech tag, social pill, gutter and discipline card padding", async ({
    page,
  }) => {
    // Tech tag: 7px/12px (`py-[7px] px-3`).
    const tag = await computed(page.locator("#work span.text-mono-xs").first(), [
      "padding-top",
      "padding-bottom",
      "padding-left",
      "padding-right",
    ]);
    expect(tag["padding-top"]).toBe("7px");
    expect(tag["padding-bottom"]).toBe("7px");
    expect(tag["padding-left"]).toBe("12px");
    expect(tag["padding-right"]).toBe("12px");

    // Social pill: 14px/22px (`py-[14px] px-[22px]`). Scoped to the social
    // links row specifically — the "LET'S TALK" mailto link shares the same
    // `href` prefix but lives outside that row.
    const pill = await computed(
      page.locator("#contact .flex.flex-wrap.gap-3 a").first(),
      ["padding-top", "padding-bottom", "padding-left", "padding-right"],
    );
    expect(pill["padding-top"]).toBe("14px");
    expect(pill["padding-bottom"]).toBe("14px");
    expect(pill["padding-left"]).toBe("22px");
    expect(pill["padding-right"]).toBe("22px");

    // Gutter: 24px, on the About section itself (`px-gutter` applied directly
    // to the `RevealSection`).
    const about = await computed(page.locator("#about"), [
      "padding-left",
      "padding-right",
    ]);
    expect(about["padding-left"]).toBe("24px");
    expect(about["padding-right"]).toBe("24px");

    // Discipline card: 28px on every side (`p-7`).
    const card = await computed(page.locator("#beyond article").first(), [
      "padding-top",
      "padding-bottom",
      "padding-left",
      "padding-right",
    ]);
    expect(card["padding-top"]).toBe("28px");
    expect(card["padding-bottom"]).toBe("28px");
    expect(card["padding-left"]).toBe("28px");
    expect(card["padding-right"]).toBe("28px");
  });

  // -------------------------------------------------------------------------
  // 9. Content
  // -------------------------------------------------------------------------

  test("content: real copy from src/content renders, not placeholder text", async ({
    page,
  }) => {
    // Project titles. `toContainText` rather than an exact match: several
    // animated text nodes elsewhere on the page carry an `sr-only` twin of
    // their string (ScrambleText, SplitText), which would double an exact
    // `textContent` comparison; a substring check is unaffected by that.
    const work = page.locator("#work");
    for (const project of projects) {
      await expect(work).toContainText(project.title);
    }

    // Discipline titles.
    const beyond = page.locator("#beyond");
    for (const discipline of disciplines) {
      await expect(beyond).toContainText(discipline.title);
    }

    // Both stack marquee rows' items.
    const stack = page.locator("#stack");
    for (const row of stackRows) {
      for (const item of row.items) {
        await expect(stack).toContainText(item);
      }
    }
  });
});

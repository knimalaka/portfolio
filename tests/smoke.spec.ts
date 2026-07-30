import { expect, test } from "@playwright/test";

test("the page loads, the intro clears, and every band is present", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));

  await page.goto("/");
  await expect(page).toHaveTitle(/Kavinda Nimalaka/);

  // The preloader locks scrolling, so it must release on its own timeline
  // (~1.35s counter + 0.2s hold + 0.88s wipe). Under reduced motion it never
  // renders at all, which `toHaveCount(0)` also satisfies.
  await expect(page.getByTestId("preloader")).toHaveCount(0, { timeout: 10_000 });

  for (const id of ["top", "about", "work", "stack", "beyond", "contact"]) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }

  // Scrolling must be released once the intro is done.
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.overflow))
    .toBe("");

  expect(problems).toEqual([]);
});

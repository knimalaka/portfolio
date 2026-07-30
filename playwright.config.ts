import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3000);
const baseURL = `http://localhost:${PORT}`;

/**
 * The suite covers three visitor profiles rather than three browsers, because
 * what changes this page's behaviour is input and motion preference, not engine:
 *
 * - `desktop`   — a fine pointer: bespoke cursor, magnetic buttons, hover previews.
 * - `mobile`    — coarse pointer and touch: all of the above must be absent.
 * - `calm`      — `prefers-reduced-motion`: no preloader, no frame work, native cursor.
 */
export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],

  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      // `isMobile` gives a coarse pointer and touch events, which is what the
      // pointer-gated components actually branch on.
      name: "mobile",
      use: { ...devices["Pixel 7"] },
    },
    {
      // `reducedMotion` sets the browser's `prefers-reduced-motion` media
      // feature, but it lives under `contextOptions` — setting it at the top
      // level of `use` is silently ignored (and, as of this Playwright version,
      // now a type error), which would make this project indistinguishable
      // from `desktop`.
      name: "calm",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        contextOptions: { reducedMotion: "reduce" },
      },
    },
  ],

  webServer: {
    command: "npm run dev",
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});

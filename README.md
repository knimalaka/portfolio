# Kavinda Nimalaka — Portfolio

A single-page portfolio: dark editorial type, an interactive canvas hero,
sticky-stacking case studies, and a bespoke cursor. Built as a faithful 1:1
implementation of the source design.

**Stack** — Next.js 16 (App Router, Turbopack) · React 19.2 · TypeScript ·
Tailwind CSS v4 · zero animation dependencies.

## Getting started

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000.

| Script              | Does                       |
| ------------------- | -------------------------- |
| `npm run dev`       | Dev server (Turbopack)     |
| `npm run build`     | Production build           |
| `npm start`         | Serve the production build |
| `npm run typecheck` | `tsc --noEmit`             |
| `npm run lint`      | ESLint (flat config)       |
| `npm run check`     | Typecheck, then lint       |

## How it is put together

Components follow atomic design — `atoms/` → `molecules/` → `organisms/` →
`templates/` — and all copy lives in `src/content/` as typed data rather than
inside JSX. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) is the full
reference: layer rules, the design-token vocabulary, and the motion runtime's
API. Read it before adding a component.

Two things are worth knowing up front:

**One animation loop.** Every scroll- and pointer-driven effect — the marquees,
the magnetic buttons, the sticky card stack, the canvas scenes, the cursor —
subscribes to a single `requestAnimationFrame` loop in `src/lib/motion`.
Components write to the DOM through refs inside their frame callback; they never
set React state at frame rate. There is no GSAP, no Framer Motion, no Lenis.

**Motion is opt-out, twice over.** `globals.css` neutralises CSS animation for
`prefers-reduced-motion`, and `useMotionPreference()` additionally lets
components skip the work entirely rather than merely hiding it — no canvas
loops, no character splitting, no timers. Pointer-only effects are gated on
`(pointer: fine)` so touch and keyboard users keep native affordances.

The source design is desktop-only; this build is responsive down to 320px, and
the handful of places that needed a judgement call are listed under
[Responsive behaviour](docs/ARCHITECTURE.md#responsive-behaviour). Four
deliberate departures from the original — all box-model or leading related — are
documented under
[Deviations from the source design](docs/ARCHITECTURE.md#deviations-from-the-source-design)
so they don't get "fixed" by mistake.

## Editing content

Nothing below needs a component change:

| To change             | Edit                         |
| --------------------- | ---------------------------- |
| Name, email, socials  | `src/config/site.ts`         |
| Availability pill     | `siteConfig.availability`    |
| Navigation            | `navLinks` in the same file  |
| Projects and previews | `src/content/projects.ts`    |
| Beyond Code cards     | `src/content/disciplines.ts` |
| Tech-stack marquees   | `src/content/stack.ts`       |
| Hero headline         | `src/content/hero.ts`        |
| About / Beyond prose  | `src/content/copy.ts`        |
| Section numbering     | `src/content/sections.ts`    |

Colours, the fluid type scale, spacing and keyframes are design tokens in
`src/app/globals.css`. Change them there, not in a component.

## Deploying to Netlify

Netlify detects Next.js and installs its Next.js runtime automatically — no
plugin declaration is needed. `netlify.toml` pins Node to the active LTS, sets
security headers, and marks hashed assets immutable.

Set one environment variable in the Netlify UI so canonical URLs and Open Graph
tags resolve to the real domain:

```
NEXT_PUBLIC_SITE_URL=https://your-domain.example
```

Without it, `src/config/site.ts` falls back to Netlify's build-time `URL`
variable, and then to localhost.

The Open Graph card is generated at build time by
`src/app/opengraph-image.tsx`, which fetches its two fonts from Google. If that
fetch ever fails it falls back to a text-free card rather than failing the build.

## A note on `npm audit`

`npm audit` reports high-severity advisories. All of them come from dependencies
that Next.js bundles for its own build tooling:

- `postcss` and `sharp`, reached only through `node_modules/next`. The offered
  "fix" is a downgrade to Next 9, which is not a fix. Neither is reachable here:
  all CSS in this project is hand-authored, and there are no raster images at
  all — the entire page is type, SVG and canvas.
- `brace-expansion`, via the ESLint toolchain. Development-only, and the patched
  release exists solely on a major line that ESLint's `minimatch@3` cannot
  consume.

Nothing vulnerable ships to the browser. Revisit when Next.js bumps them
upstream.

## Licence

[MIT](LICENSE)

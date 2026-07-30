# Architecture

A single-page portfolio built on Next.js App Router, Tailwind v4 and a shared
animation-frame runtime. No animation libraries: every scroll- and
pointer-driven effect runs through one `requestAnimationFrame` loop.

## Layout

```
src/
  app/            route, layout, metadata, client providers
  components/
    atoms/        indivisible pieces; no knowledge of page structure
    molecules/    small compositions of atoms; one responsibility
    organisms/    a whole band of the page; owns its own layout
    templates/    page assembly and ordering
  hooks/          reusable behaviour (one concern per file)
  lib/
    motion/       the frame loop, motion prefs, reveal, cursor, stage
    canvas/       pure 2D renderers, framework-agnostic
    utils/        cn()
  config/         site identity, contact, nav
  content/        all copy, as typed data
```

### Layer rules

- An atom may import from `lib/` and `hooks/`. It never imports another
  component layer.
- A molecule may import atoms. An organism may import molecules and atoms.
- Nothing imports downward (an atom never imports an organism) and nothing
  imports sideways within a layer, with one exception: molecules under
  `molecules/` may compose each other where the pairing is intrinsic
  (`DisciplineCard` owns a `DisciplineVisual`).
- **No barrel files under `components/`.** Import by full path —
  `@/components/atoms/mono-label` — so parallel work never contends over a
  shared `index.ts`. `lib/motion` does have a barrel; use it.

### Conventions

- Files are `kebab-case.tsx`; exports are `PascalCase`. One component per file,
  named-exported (no default exports outside `app/`).
- `"use client"` goes only on components that actually need the browser. Static
  atoms (`MonoLabel`, `TechTag`, `DisplayText`, `StarBurst`) stay server
  components. Keep the boundary as low in the tree as possible.
- Props interfaces are exported and named `<Component>Props`.
- Every component takes an optional `className` appended last via `cn()`, so a
  caller can adjust spacing without a wrapper div.
- Comment the *why* — a magic constant lifted from the design, a non-obvious
  ordering requirement. Do not narrate what the code plainly does.

## Design tokens

Defined in `src/app/globals.css`. Never hard-code a hex, a `clamp()` or a
keyframe in a component.

### Colour

| Token          | Value     | Used for                                  |
| -------------- | --------- | ----------------------------------------- |
| `ink`          | `#0a0a0a` | page background, inverted foreground      |
| `ink-soft`     | `#0d0d0c` | second sticky work card                   |
| `ink-panel`    | `#0b0b0b` | hover preview panel                       |
| `bone`         | `#e8e6e1` | foreground; background of "Beyond Code"   |
| `accent`       | `#ff4d00` | the one accent — used sparingly           |
| `live`         | `#3ddc84` | availability dot, telemetry green         |
| `muted`        | `#8a877f` | mono chrome on ink                        |
| `muted-strong` | `#a5a29a` | project summaries on ink                  |
| `dim`          | `#55524b` | footer chrome; mono chrome on bone        |
| `dim-strong`   | `#3f3d38` | body copy on bone                         |

Alpha comes from the slash modifier: `border-bone/8`, `text-bone/45`,
`bg-accent/60`. Design values map as `0.05→/5`, `0.08→/8`, `0.12→/12`,
`0.14→/14`, `0.25→/25`, `0.3→/30`.

### Type

`font-display` (Anton), `font-sans` (Space Grotesk), `font-mono` (JetBrains
Mono). Sizes carry their line-height:

`text-mono-2xs` 10px · `text-mono-xs` 11px · `text-mono-sm` 12px ·
`text-mono-base` 13px · `text-body-lead` fluid 15→18 ·
`text-heading-about` fluid 30→68 · `text-display-hero` 46→215 ·
`text-display-section` 64→190 · `text-display-project` 48→150 ·
`text-display-beyond` 52→160 · `text-display-talk` 58→230 ·
`text-display-card` 36→56 · `text-display-letter` 40→116 ·
`text-marquee-sm` 44→110 · `text-marquee-lg` 64→180 · `text-counter` 44→110

Tracking: `tracking-label` (0.12em, section headers) and `tracking-chrome`
(0.08em, everything else mono).

### Rhythm

`px-gutter` (24px) · `py-section` (14vh) · `py-section-lg` (18vh) ·
`*-stack` (7vh) · `*-stack-sm` (6vh)

### Utilities

- `text-outline` — hollow display type. Override with
  `[--outline-width:1px]` and `[--outline-color:var(--color-ink)]`.
  Defaults: 1.5px, bone.
- `fill-up` + `hover:fill-up-active` — the bottom-up orange wipe.
- Easing: `ease-out-expo`, `ease-in-out-expo`, `ease-in-out-quart`.
- Ambient animation: `animate-pulse-dot`, `animate-blink`, `animate-string`,
  `animate-trace`, `animate-grapple-a`, `animate-grapple-b`.

## Motion runtime (`@/lib/motion`)

### `useFrame(callback, enabled?)`

Runs `callback(frame)` once per animation frame from the page's single loop.

```ts
useFrame((frame) => {
  el.current!.style.transform = `translate3d(0,${frame.scrollVelocity}px,0)`;
}, !calm);
```

`frame` is `{ time, delta, scrollY, scrollVelocity, pointerX, pointerY,
pointerActive, viewportWidth, viewportHeight }`. `scrollVelocity` is a smoothed
signed px-per-frame value.

Rules, without exception:

- **Write to the DOM through refs. Never call a state setter inside a frame
  callback.** React state is for hover boundaries and reveal flags only.
- The same `frame` object is reused every frame. Read from it; never retain it.
- Pass `enabled: false` (typically `!calm` or `finePointer`) rather than
  subscribing and returning early.
- Cache `getBoundingClientRect()` results where the design allows; do not read
  layout for elements that are off-screen.

### `useMotionPreference() → { calm, finePointer }`

`calm` is `prefers-reduced-motion`. When set, skip the work entirely — no
canvas, no character splitting, no timers — and render the finished state.
`finePointer` gates anything meaningless without a mouse.

### `RevealSection` / `useRevealed()`

Wrap a band in `<RevealSection as="section" id="about">`. Descendants call
`useRevealed()` and apply their own transition. Reveals fire once.

Stagger is explicit: each revealing child takes an `index` prop and derives its
own delay. Do not walk the DOM to infer order.

### `useStage() → { hasEntered, isInstant, onEntered }`

`hasEntered` is false while the preloader covers the viewport. The nav and hero
hold their entrance until it flips. `isInstant` means apply the end state with
no transition.

### `useCursor() → { state, preview }`

Driven by one delegated document listener reading data attributes. Components
opt in declaratively:

- `data-cursor="view" | "arrow" | "link"` — declares a cursor zone. Links and
  buttons resolve to `link` automatically; a `data-cursor` on the link itself
  overrides.
- `data-preview="graph|telemetry|atmosphere"` plus
  `data-preview-label="HIREPULSE AI — LIVE GRAPH"` — asks for the canvas
  preview panel.

## Source design

The design being rebuilt is a single self-contained HTML file at:

```
C:\Users\KAVIND~1\AppData\Local\Temp\claude\C--Projects-AI-portfolio\07666242-0170-47a5-8acd-793f432d7c68\scratchpad\design.html
```

Markup is lines 32–280; behaviour is the `Component` class at lines 283–683.
Match its numeric constants exactly — easing curves, delays, lerp factors,
radii, magnitudes. Where the design uses a design-tool-only attribute
(`data-screen-label`, `style-hover`, `data-*` animation hooks), translate it to
the idiom described above rather than reproducing it.

## Deviations from the source design

The rebuild was verified by extracting computed styles from the original and
diffing them against the same measurements here at an identical viewport. Type
scale, colour, tracking, padding, borders and section heights match. Four
differences are deliberate and are listed here so they are not "fixed" later.

**Box model.** The design ships no CSS reset, so it renders as `content-box`;
Tailwind's preflight applies `border-box`. Two elements declare both a padding
and a height, so they resolve differently:

| Element          | Declared                 | Original renders | Here |
| ---------------- | ------------------------ | ---------------- | ---- |
| Hero             | `min-height:100vh` + 118px padding | 100vh + 118px | exactly 100svh |
| Discipline card  | `min-height:420px` + 28px padding  | 476px         | 420px |

Keeping `border-box` is the right call in both cases. The hero's extra 118px
pushed its bottom rule — including the "SCROLL ↓" prompt — below the fold, which
defeats the prompt and worsens on a short screen. The card honours the 420px the
design actually asks for. Reproducing the old numbers would mean hard-coding a
box-model accident that reads as a mistake next to the design's own `420px`.

**Mono leading.** Tailwind's preflight sets `line-height: 1.5` on the root; the
unreset design inherits `normal`. Left alone this added ~2px to every mono label
and inflated the nav bar, the tag pills and both footer rules. The `--text-mono-*`
tokens therefore pair with `line-height: normal` explicitly.

**Hero letter-spacing.** The design's `letter-spacing: 0.005em` on the `h1`
resolves against the browser-default `2em` heading size, computing to 0.16px.
Preflight resets headings to `font-size: inherit`, so the same declaration
computes to 0.08px. A sub-pixel difference per character; not chased.

**Reduced motion.** The design keeps its bespoke cursor under
`prefers-reduced-motion`. Here the cursor is not rendered at all, so
`globals.css` restores `cursor: auto` inside the reduced-motion block — otherwise
those visitors would get a hidden system cursor and no replacement.

## Responsive behaviour

The design is desktop-only. The rebuild is verified to have no horizontal
overflow and no clipped or overlapping text at 320px, 375px, 800px and 1280px.
Where mobile needed a decision:

- Full-height boxes use `svh`, not `vh`. On mobile `100vh` is the *large*
  viewport, so content lands behind the browser toolbar. `svh` is the
  always-visible height and equals `vh` on desktop. `dvh` is deliberately
  avoided on the sticky work cards — a card that changes height mid-scroll makes
  the stack jump.
- `SectionHeader` wraps as a whole below ~500px. Without that both cells get
  squeezed instead and break mid-label: the original gives "004 / BEYOND CODE"
  106px when it needs 150px.
- The hero asterisk drops to `30vh` below `sm`. It and the meta readout are both
  pinned top-right, and at 375px they overlap at the design's `20vh`.
- Grid tracks use `minmax(min(290px,100%),1fr)`. A bare `290px` overflows
  viewports under ~340px.
- Marquee item padding has a px floor (`px-3 sm:px-[1.4vw]`); `1.4vw` collapses
  to ~5px on a phone and crowds the words.
- Spacing and gaps scale down at small widths; the type scale never does — the
  fluid `clamp()` tokens already handle it. No content is dropped at any width.

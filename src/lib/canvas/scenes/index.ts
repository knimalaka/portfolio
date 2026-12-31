/**
 * The preview scene registry.
 *
 * Keys are the `PreviewKind` values from `@/content/projects`, but they stay
 * plain strings here so the renderers keep no dependency on the content layer —
 * the same reason `PreviewTarget.kind` in the motion runtime is a string. An
 * unknown key resolves to `undefined` and the panel simply paints nothing.
 *
 * This is the one `index.ts` in the canvas library; the ban on barrels applies
 * to `components/`, and here the registry *is* the module.
 */

import type { SceneFactory } from "../types";
import { createBuilderScene } from "./builder";
import { createFeedScene } from "./feed";
import { createGraphScene } from "./graph";
import { createLedgerScene } from "./ledger";
import { createTelemetryScene } from "./telemetry";

const registry: Record<string, SceneFactory> = {
  graph: createGraphScene,
  telemetry: createTelemetryScene,
  builder: createBuilderScene,
  ledger: createLedgerScene,
  feed: createFeedScene,
};

export const sceneRegistry: Readonly<Record<string, SceneFactory>> = registry;

/** Resolves a scene key. Returns `undefined` for `null` and unknown keys. */
export function getSceneFactory(kind: string | null | undefined): SceneFactory | undefined {
  if (!kind) return undefined;
  // `hasOwn` keeps inherited names (`constructor`, `toString`) from resolving.
  return Object.hasOwn(registry, kind) ? registry[kind] : undefined;
}

export {
  createBuilderScene,
  createFeedScene,
  createGraphScene,
  createLedgerScene,
  createTelemetryScene,
};

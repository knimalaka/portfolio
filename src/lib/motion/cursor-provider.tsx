"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useMotionPreference } from "./motion-provider";
import type { CursorState } from "./types";

/**
 * A hovered element that has asked for a canvas preview.
 *
 * `kind` is left as a plain string so this runtime stays independent of the
 * content layer; the preview panel maps it to a scene and ignores anything it
 * does not recognise.
 */
export interface PreviewTarget {
  kind: string;
  label: string;
}

export interface CursorValue {
  state: CursorState;
  preview: PreviewTarget | null;
}

const CursorContext = createContext<CursorValue | null>(null);

const CURSOR_STATES = new Set<string>(["default", "link", "view", "arrow"]);

function resolveCursorState(target: Element): CursorState {
  // Links and buttons win over the zone they sit in, so a button inside the
  // footer's arrow zone still reads as a link.
  const interactive = target.closest("a, button");
  if (interactive instanceof HTMLElement) {
    const requested = interactive.dataset.cursor;
    return requested && CURSOR_STATES.has(requested)
      ? (requested as CursorState)
      : "link";
  }

  const zone = target.closest("[data-cursor]");
  if (zone instanceof HTMLElement) {
    const requested = zone.dataset.cursor;
    if (requested && CURSOR_STATES.has(requested)) return requested as CursorState;
  }

  return "default";
}

function resolvePreview(target: Element): PreviewTarget | null {
  const host = target.closest("[data-preview]");
  if (!(host instanceof HTMLElement)) return null;

  const kind = host.dataset.preview;
  if (!kind) return null;

  return { kind, label: host.dataset.previewLabel ?? "" };
}

/**
 * Tracks what the pointer is over, for the bespoke cursor and the hover
 * preview panel.
 *
 * One delegated listener on the document reads declarative `data-cursor` and
 * `data-preview` attributes, so components opt in by describing themselves
 * rather than by wiring up handlers. State changes only at hover boundaries,
 * never per frame.
 */
export function CursorProvider({ children }: { children: ReactNode }) {
  const { calm, finePointer } = useMotionPreference();
  const [state, setState] = useState<CursorState>("default");
  const [preview, setPreview] = useState<PreviewTarget | null>(null);

  const enabled = finePointer && !calm;

  useEffect(() => {
    if (!enabled) return;

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const target = event.target;
      if (!(target instanceof Element)) return;

      setState(resolveCursorState(target));
      setPreview((current) => {
        const next = resolvePreview(target);
        // Keep the same object while hovering one target so the preview scene
        // is not torn down and rebuilt on every child element crossed.
        if (current?.kind === next?.kind && current?.label === next?.label) {
          return current;
        }
        return next;
      });
    };

    const onLeave = () => {
      setState("default");
      setPreview(null);
    };

    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, [enabled]);

  // Derived rather than reset from an effect: when the runtime is disabled the
  // tracked state is simply not reported, which avoids a cascading render on
  // mount for every touch and reduced-motion visitor.
  const value = useMemo<CursorValue>(
    () => (enabled ? { state, preview } : { state: "default", preview: null }),
    [enabled, state, preview],
  );

  return <CursorContext.Provider value={value}>{children}</CursorContext.Provider>;
}

export function useCursor(): CursorValue {
  const value = useContext(CursorContext);
  if (!value) {
    throw new Error("useCursor must be used inside <CursorProvider>.");
  }
  return value;
}

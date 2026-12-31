"use client";

import { useSyncExternalStore } from "react";

import { siteConfig } from "@/config/site";

/** Inlined by `next.config.ts`; identical in the prerender and at hydration. */
const BUILD_YEAR = Number(process.env.BUILD_YEAR);

const yearFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: siteConfig.location.timeZone,
  year: "numeric",
});

const readYear = () => Number(yearFormat.format(new Date()));
const readBuildYear = () => BUILD_YEAR;

/** The year is read on render; nothing needs to notify a page left open. */
const subscribe = () => () => {};

/**
 * The current year in the site's home time zone.
 *
 * The page is prerendered, so reading the date on the server alone would freeze
 * it at the last deploy. Hydration uses the build year, then React re-renders
 * with the live one if they differ.
 */
export function useCurrentYear(): number {
  return useSyncExternalStore(subscribe, readYear, readBuildYear);
}

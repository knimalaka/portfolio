"use client";

import { useEffect, useState } from "react";

import { siteConfig } from "@/config/site";

/**
 * Rendered on the server and for the first client paint. The real time cannot
 * be produced during SSR without risking a hydration mismatch — the server's
 * second and the client's second are never the same one.
 */
export const CLOCK_PLACEHOLDER = "--:--:--";

/** The design's 1s tick. */
const CLOCK_INTERVAL = 1000;

function readTime(timeZone: string): string {
  try {
    return new Date().toLocaleTimeString("en-GB", { timeZone, hour12: false });
  } catch {
    // An engine without full ICU data throws on a named zone. Characters
    // 17-24 of a UTC string are its `HH:MM:SS` field.
    return new Date().toUTCString().slice(17, 25);
  }
}

/**
 * The wall clock in the site's home time zone, ticking once a second.
 *
 * Returns `CLOCK_PLACEHOLDER` until the first client effect runs.
 */
export function useLiveClock(): string {
  const [time, setTime] = useState(CLOCK_PLACEHOLDER);

  useEffect(() => {
    const timeZone = siteConfig.location.timeZone;
    const tick = () => setTime(readTime(timeZone));

    tick();
    const interval = window.setInterval(tick, CLOCK_INTERVAL);
    return () => window.clearInterval(interval);
  }, []);

  return time;
}

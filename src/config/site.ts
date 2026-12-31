/**
 * Identity, contact and deployment constants.
 *
 * Everything a future edit is likely to touch — an email, a handle, an
 * availability flag — is here rather than inside a component.
 */

/**
 * Absolute origin used for canonical URLs and Open Graph tags.
 *
 * Resolution order:
 *  1. `NEXT_PUBLIC_SITE_URL` — set this in Netlify for the production domain.
 *  2. `URL` — injected by Netlify at build time (the site's primary URL).
 *  3. localhost, for `next dev`.
 *
 * Only read during server rendering, so the unprefixed Netlify variable is
 * safe to use here.
 */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? process.env.URL ?? "http://localhost:3000";

export interface SocialLink {
  /** Mono label rendered in the button, without the trailing arrow. */
  label: string;
  href: string;
  /** External links open in a new tab and get `rel="noreferrer"`. */
  external: boolean;
}

export const siteConfig = {
  name: "Kavinda Nimalaka",
  /** Nav monogram, with a two-digit year. The copyright sign is intentional. */
  monogram: (year: number) => `KN©${String(year).slice(-2)}`,
  role: "Software Engineer & AI Builder",
  discipline: "WEB, MOBILE & DESKTOP DEVELOPER — ENTERPRISE & AI",
  description:
    "Kavinda Nimalaka is a full-stack software engineer in Colombo, Sri Lanka, building enterprise systems in Java and Spring Boot and AI products with React and LLM pipelines.",
  email: "kavinda@kavindanimalaka.com",

  location: {
    city: "Colombo",
    country: "Sri Lanka",
    /**
     * Shown in the hero readout in place of `country`: based in Colombo, but
     * open to work from anywhere. `country` is kept separate since it still
     * describes a location fact (used as-is in the Open Graph image).
     */
    reach: "WORLDWIDE",
    /** Rendered verbatim; the primes are typographic, not quote marks. */
    coordinates: "6°55′N / 79°51′E",
    timeZone: "Asia/Colombo",
    utcLabel: "COLOMBO / UTC+5:30",
  },

  /**
   * Flip `isAvailable` to swap the hero status pill from a pulsing green dot
   * to a static grey one.
   */
  availability: {
    isAvailable: true,
    availableLabel: "AVAILABLE FOR WORK",
    bookedLabel: "CURRENTLY BOOKED",
  },

  credits: {
    /** Pair with `useCurrentYear()` so the year never goes stale. */
    copyright: (year: number) => `© ${year} KAVINDA NIMALAKA`,
  },
} as const;

export const socialLinks: readonly SocialLink[] = [
  { label: "EMAIL", href: `mailto:${siteConfig.email}`, external: false },
  {
    label: "LINKEDIN",
    href: "https://www.linkedin.com/in/kavinda-nimalaka",
    external: true,
  },
  { label: "GITHUB", href: "https://github.com/knimalaka", external: true },
] as const;

/** Primary navigation. `CONTACT` is accented as the standing call to action. */
export const navLinks = [
  { label: "ABOUT", href: "#about" },
  { label: "WORK", href: "#work" },
  { label: "STACK", href: "#stack" },
  { label: "CONTACT", href: "#contact", accent: true },
] as const;

import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.name} — ${siteConfig.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#0a0a0a";
const BONE = "#e8e6e1";
const ACCENT = "#ff4d00";
const MUTED = "#8a877f";

const HEADLINE_TOP = "KAVINDA";
const HEADLINE_BOTTOM = "NIMALAKA";
const ROLE = "SOFTWARE ENGINEER & AI BUILDER";
const META = `${siteConfig.location.city.toUpperCase()} — ${siteConfig.location.country.toUpperCase()}`;

/**
 * Fetches a Google font as a raw font file.
 *
 * The `text` parameter makes Google return a subset containing only the glyphs
 * actually rendered, which keeps the download to a few kilobytes. No
 * `User-Agent` is sent deliberately: Google serves TrueType to unrecognised
 * clients, and the renderer behind `ImageResponse` cannot parse woff2.
 */
async function loadGoogleFont(family: string, text: string): Promise<ArrayBuffer> {
  const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(
    family,
  )}&text=${encodeURIComponent(text)}`;

  const cssResponse = await fetch(cssUrl);
  if (!cssResponse.ok) {
    throw new Error(`Font CSS request failed for ${family}: ${cssResponse.status}`);
  }

  const css = await cssResponse.text();
  const source = css.match(/src:\s*url\(([^)]+)\)\s*format\('(?:opentype|truetype)'\)/);
  if (!source) {
    throw new Error(`No TrueType source found for ${family}`);
  }

  const fontResponse = await fetch(source[1]);
  if (!fontResponse.ok) {
    throw new Error(`Font download failed for ${family}: ${fontResponse.status}`);
  }

  return fontResponse.arrayBuffer();
}

/** The four hairlines from the page's fixed column overlay. */
function ColumnRules() {
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex" }}>
      {[0, 1, 2, 3].map((column) => (
        <div
          key={column}
          style={{
            flex: 1,
            borderRight: column < 3 ? `1px solid rgba(232,230,225,0.07)` : "none",
          }}
        />
      ))}
    </div>
  );
}

/** The four-bar accent star, echoing the favicon and the hero. */
function Star({ size: starSize }: { size: number }) {
  return (
    <svg width={starSize} height={starSize} viewBox="0 0 100 100" fill={ACCENT}>
      <rect x="46" y="2" width="8" height="96" rx="4" />
      <rect x="46" y="2" width="8" height="96" rx="4" transform="rotate(45 50 50)" />
      <rect x="46" y="2" width="8" height="96" rx="4" transform="rotate(90 50 50)" />
      <rect x="46" y="2" width="8" height="96" rx="4" transform="rotate(135 50 50)" />
    </svg>
  );
}

/**
 * Text-free card, used only if the font fetch fails during the build.
 *
 * The text renderer needs a real font buffer for any glyph, so the fallback
 * cannot contain type — it keeps the brand marks and lets the build succeed
 * rather than failing the whole deploy over a social preview.
 */
function fallbackImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          background: INK,
          padding: 72,
        }}
      >
        <ColumnRules />
        <div style={{ position: "absolute", top: 72, right: 72, display: "flex" }}>
          <Star size={120} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", width: 620, height: 34, background: BONE }} />
          <div
            style={{
              display: "flex",
              width: 760,
              height: 34,
              border: `2px solid ${BONE}`,
            }}
          />
          <div style={{ display: "flex", width: 300, height: 34, background: ACCENT }} />
        </div>
      </div>
    ),
    size,
  );
}

export default async function Image() {
  let anton: ArrayBuffer;
  let mono: ArrayBuffer;

  try {
    [anton, mono] = await Promise.all([
      loadGoogleFont("Anton", `${HEADLINE_TOP}${HEADLINE_BOTTOM}${ROLE}`),
      loadGoogleFont("JetBrains Mono:wght@700", `${ROLE}${META}·`),
    ]);
  } catch {
    return fallbackImage();
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          background: INK,
          padding: "0 72px 60px",
        }}
      >
        <ColumnRules />

        <div style={{ position: "absolute", top: 64, right: 72, display: "flex" }}>
          <Star size={104} />
        </div>

        <div
          style={{
            position: "absolute",
            top: 72,
            left: 72,
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: "JetBrains Mono",
            fontSize: 22,
            letterSpacing: "0.14em",
            color: MUTED,
          }}
        >
          <div
            style={{
              display: "flex",
              width: 12,
              height: 12,
              borderRadius: 999,
              background: "#3ddc84",
            }}
          />
          {META}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontFamily: "Anton",
            fontSize: 172,
            lineHeight: 0.88,
            letterSpacing: "0.005em",
          }}
        >
          <div style={{ display: "flex", color: BONE }}>{HEADLINE_TOP}</div>
          <div
            style={{
              display: "flex",
              color: "transparent",
              WebkitTextStroke: `2px ${BONE}`,
            }}
          >
            {HEADLINE_BOTTOM}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            marginTop: 44,
            paddingTop: 28,
            borderTop: `1px solid rgba(232,230,225,0.16)`,
            fontFamily: "JetBrains Mono",
            fontSize: 26,
            letterSpacing: "0.1em",
            color: BONE,
          }}
        >
          {ROLE}
          <div style={{ display: "flex", color: ACCENT }}>·</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Anton", data: anton, weight: 400, style: "normal" },
        { name: "JetBrains Mono", data: mono, weight: 700, style: "normal" },
      ],
    },
  );
}

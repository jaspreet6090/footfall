export const APP_NAME = "Footfall";
export const APP_TAGLINE = "Website analytics without the creepy part.";
/** The original author and copyright holder: shown in the footer, legal pages and metadata. */
export const AUTHOR = {
  name: "Jaspreet Singh",
  role: "Full Stack Engineer",
  email: "jaspreetsingh6090@gmail.com",
  url: "https://jaspreet.dev",
  github: "https://github.com/jaspreet6090",
  linkedin: "https://www.linkedin.com/in/jaspreetsingh6090",
};
export const COPYRIGHT = "© 2026 Jaspreet Singh";
export const LICENSE_NAME = "AGPL-3.0";
/** Date shown on the privacy, cookie and terms pages. Change it when you change them. */
export const LEGAL_UPDATED = "22 December 2026";

export const APP_DESCRIPTION =
  "Privacy-friendly website analytics. A 1.3 KB script, no cookies, no personal data, and the numbers you actually need.";

// Deployment settings. Read on the server only (no client component imports
// this file), and baked into static pages at build time: redeploy after
// changing them.

/** Where the hosted app lives: shown in docs and snippets, used for link previews. */
export const PUBLIC_URL = (process.env.APP_URL || "https://footfall.jaspreet.dev").replace(/\/$/, "");

/**
 * Shows the "Try the demo" buttons, which sign visitors in to a shared,
 * read-only demo account. On by default locally; set DEMO_ENABLED=true in production.
 */
export const DEMO_ENABLED = process.env.DEMO_ENABLED
  ? process.env.DEMO_ENABLED === "true"
  : process.env.NODE_ENV !== "production";

/** False once the owner sets DISABLE_SIGNUP=true. */
export const SIGNUPS_OPEN = process.env.DISABLE_SIGNUP !== "true";

/** Optional link to the source code, shown in the footer. */
export const SOURCE_URL = process.env.SOURCE_URL ?? "";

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
export const LEGAL_UPDATED = "23 December 2026";

/** The title and description search engines show for the home page. */
export const SEO_TITLE = "Footfall: Privacy-friendly website analytics without cookies";
export const APP_DESCRIPTION =
  "Free, open-source website analytics with no cookies and no personal data. A 1.3 KB script and a privacy-friendly Google Analytics alternative.";
export const SEO_KEYWORDS = [
  "privacy-friendly analytics",
  "cookie-free analytics",
  "cookieless analytics",
  "website analytics",
  "web analytics",
  "GDPR-friendly analytics",
  "Google Analytics alternative",
  "open-source analytics",
  "self-hosted analytics",
  "lightweight analytics script",
  "Next.js analytics",
  "Footfall",
  "Jaspreet Singh",
];

// Deployment settings. Read on the server only (no client component imports
// this file), and baked into static pages at build time: redeploy after
// changing them.

/** The original hosted app, which this repository is the source of. */
const HOSTED_URL = "https://footfall.jaspreet.dev";
/** Where the hosted app lives: shown in docs and snippets, used for link previews. */
export const PUBLIC_URL = (process.env.APP_URL || HOSTED_URL).replace(/\/$/, "");

/**
 * Turns on the public /demo dashboard and the "Try the demo" buttons that open
 * it. On by default locally; set DEMO_ENABLED=true in production.
 */
export const DEMO_ENABLED = process.env.DEMO_ENABLED
  ? process.env.DEMO_ENABLED === "true"
  : process.env.NODE_ENV !== "production";

/** False once the owner sets DISABLE_SIGNUP=true. */
export const SIGNUPS_OPEN = process.env.DISABLE_SIGNUP !== "true";

/** Optional link to the source code, shown in the footer. */
export const SOURCE_URL = process.env.SOURCE_URL ?? "";
/**
 * Google Search Console HTML-tag verification codes (only the content="..." values).
 * The original hosted app's code is built in and sent only from its own address,
 * so a copy on another domain never carries it. GOOGLE_SITE_VERIFICATION adds one.
 */
export const GOOGLE_SITE_VERIFICATION = Array.from(
  new Set([
    PUBLIC_URL === HOSTED_URL ? "vEV64QQJAKUC-ZWVpiZa15EP2C08rDgcJV9CZwkoquU" : "",
    process.env.GOOGLE_SITE_VERIFICATION ?? "",
  ]),
).filter(Boolean);

/**
 * The Product Hunt badge and card on the home page (src/components/product-hunt-badge.tsx).
 * Like the Search Console code above, only the original hosted app shows them.
 */
export const PRODUCT_HUNT =
  PUBLIC_URL === HOSTED_URL
    ? {
        postId: "1378440",
        url: "https://www.producthunt.com/products/footfall?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-footfall",
        label: "Footfall - Privacy-friendly website analytics without cookies | Product Hunt",
        cardUrl: "https://www.producthunt.com/products/footfall?embed=true&utm_source=embed&utm_medium=post_embed",
        tagline: "Privacy-friendly website analytics without cookies",
      }
    : null;

/**
 * Email, sent through Resend. Everything that sends email is off until both
 * RESEND_API_KEY and EMAIL_FROM are set. EMAIL_FROM is the sender, on a domain
 * verified in Resend: "Footfall <hello@example.com>".
 *
 * With email on, sign-up also confirms the address: the account is only
 * created once the 6-digit code we email is typed in (src/lib/auth/signup.ts).
 */
export const EMAIL_FROM = process.env.EMAIL_FROM ?? "";
export const EMAIL_ENABLED = Boolean(process.env.RESEND_API_KEY && EMAIL_FROM);

/**
 * Accounts that can open /admin (users, contact messages, product updates):
 * ADMIN_EMAILS, comma-separated. Without email set up, sign-up can't confirm
 * addresses, so list only addresses that already have an account.
 */
export const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

/** The contact form is on once there is an admin to read its messages. */
export const CONTACT_ENABLED = ADMIN_EMAILS.length > 0;
/** Where contact messages are emailed, and where replies to our emails go. */
export const CONTACT_EMAIL = (process.env.CONTACT_EMAIL ?? "").trim() || ADMIN_EMAILS[0] || "";

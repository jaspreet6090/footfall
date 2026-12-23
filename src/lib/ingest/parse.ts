import Bowser from "bowser";

// ---------------------------------------------------------------------------
// Browser, OS and device (only these coarse names are stored, never the UA)
// ---------------------------------------------------------------------------

export function parseUserAgent(userAgent: string, screenWidth?: number) {
  const parsed = Bowser.parse(userAgent);
  let device: string | undefined = parsed.platform.type;
  if (!device && screenWidth) {
    device = screenWidth < 576 ? "mobile" : screenWidth < 992 ? "tablet" : "desktop";
  }
  return {
    browser: parsed.browser.name ?? null,
    os: parsed.os.name ?? null,
    device: device ? device[0].toUpperCase() + device.slice(1) : null,
  };
}

// ---------------------------------------------------------------------------
// Traffic sources
// ---------------------------------------------------------------------------

const KNOWN_REFERRERS: [RegExp, string][] = [
  [/(^|\.)google\.[a-z.]+$/, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)yahoo\.[a-z.]+$/, "Yahoo"],
  [/(^|\.)yandex\.[a-z.]+$/, "Yandex"],
  [/(^|\.)baidu\.com$/, "Baidu"],
  [/(^|\.)ecosia\.org$/, "Ecosia"],
  [/(^|\.)brave\.com$/, "Brave Search"],
  [/^(t\.co|(.+\.)?twitter\.com|(.+\.)?x\.com)$/, "X (Twitter)"],
  [/(^|\.)facebook\.com$|^fb\.me$/, "Facebook"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, "LinkedIn"],
  [/(^|\.)reddit\.com$/, "Reddit"],
  [/^news\.ycombinator\.com$/, "Hacker News"],
  [/(^|\.)github\.com$/, "GitHub"],
  [/(^|\.)youtube\.com$|^youtu\.be$/, "YouTube"],
  [/(^|\.)producthunt\.com$/, "Product Hunt"],
  [/(^|\.)chatgpt\.com$|^chat\.openai\.com$/, "ChatGPT"],
  [/(^|\.)perplexity\.ai$/, "Perplexity"],
  [/^claude\.ai$/, "Claude"],
  [/(^|\.)dev\.to$/, "DEV"],
  [/(^|\.)medium\.com$/, "Medium"],
  [/(^|\.)bsky\.app$/, "Bluesky"],
];

// Android apps that open links in their own browser send android-app://<package>
// as the referrer instead of a web address.
const KNOWN_ANDROID_APPS: Record<string, string> = {
  "com.linkedin.android": "LinkedIn",
  "com.google.android.googlequicksearchbox": "Google",
  "com.twitter.android": "X (Twitter)",
  "com.facebook.katana": "Facebook",
  "com.instagram.android": "Instagram",
  "com.reddit.frontpage": "Reddit",
  "com.google.android.youtube": "YouTube",
};

const KNOWN_UTM_SOURCES: Record<string, string> = {
  google: "Google",
  bing: "Bing",
  facebook: "Facebook",
  fb: "Facebook",
  instagram: "Instagram",
  ig: "Instagram",
  twitter: "X (Twitter)",
  x: "X (Twitter)",
  linkedin: "LinkedIn",
  reddit: "Reddit",
  youtube: "YouTube",
  github: "GitHub",
  hackernews: "Hacker News",
  hn: "Hacker News",
  producthunt: "Product Hunt",
  chatgpt: "ChatGPT",
  "chatgpt.com": "ChatGPT",
};

export function sourceFromHost(host: string): string {
  const bare = host.toLowerCase().replace(/^(www|m|l|lm|mobile)\./, "");
  for (const [pattern, name] of KNOWN_REFERRERS) {
    if (pattern.test(bare)) return name;
  }
  return bare;
}

function clean(value: string | null, max = 200): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

export type Attribution = {
  referrer: string | null;
  source: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
};

/**
 * Works out where a visit came from. utm_source (or ?ref=) wins over the
 * Referer header; links from the site itself don't count as a source.
 */
export function attribution(pageUrl: URL, referrer: string | null): Attribution {
  const q = pageUrl.searchParams;
  const utmSource = clean(q.get("utm_source") ?? q.get("ref") ?? q.get("source"));

  let referrerHost: string | null = null;
  let referrerUrl: string | null = null;
  let appSource: string | null = null;
  if (referrer) {
    try {
      const ref = new URL(referrer);
      const sameSite =
        ref.hostname.replace(/^www\./, "") === pageUrl.hostname.replace(/^www\./, "");
      if (!sameSite && /^https?:$/.test(ref.protocol)) {
        referrerHost = ref.hostname;
        // Keep the origin and path only: query strings can carry personal data.
        referrerUrl = `${ref.origin}${ref.pathname}`.slice(0, 500);
      } else if (ref.protocol === "android-app:") {
        appSource = KNOWN_ANDROID_APPS[ref.hostname.toLowerCase()] ?? null;
      }
    } catch {
      // malformed values: ignore
    }
  }

  const source = utmSource
    ? (KNOWN_UTM_SOURCES[utmSource.toLowerCase()] ?? utmSource)
    : referrerHost
      ? sourceFromHost(referrerHost)
      : appSource;

  return {
    referrer: referrerUrl,
    source,
    utmSource,
    utmMedium: clean(q.get("utm_medium")),
    utmCampaign: clean(q.get("utm_campaign")),
    utmContent: clean(q.get("utm_content")),
    utmTerm: clean(q.get("utm_term")),
  };
}

// ---------------------------------------------------------------------------
// Request metadata
// ---------------------------------------------------------------------------

export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip") || headers.get("cf-connecting-ip") || "unknown";
}

/** Country from the hosting platform's geo header (Vercel, Cloudflare, or your own proxy). */
export function countryFromHeaders(headers: Headers): string | null {
  const code = (
    headers.get("x-vercel-ip-country") ??
    headers.get("cf-ipcountry") ??
    headers.get("x-country-code") ??
    ""
  ).toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== "XX" ? code : null;
}

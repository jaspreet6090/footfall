import { cacheLife } from "next/cache";
import { APP_NAME, PRODUCT_HUNT } from "@/lib/config";

const WIDTH = 250;
const HEIGHT = 54;

/**
 * Product Hunt's badge image, fetched by our server and handed to the page as
 * a data: address, so a visitor's browser never contacts Product Hunt. Product
 * Hunt's own embed code loads the image straight from their servers, which
 * tells them about every visit and sets one of their cookies: both things the
 * privacy and cookie pages say this site doesn't do.
 *
 * The image carries the live upvote count, so it is fetched again every hour
 * (Product Hunt itself only refreshes it every four). Returns null when it
 * can't be fetched, and then tries again within a minute.
 */
async function badgeImage(postId: string, theme: "light" | "dark") {
  "use cache";
  try {
    const response = await fetch(
      `https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=${postId}&theme=${theme}`,
      { signal: AbortSignal.timeout(5000) },
    );
    const svg = response.ok ? await response.text() : "";
    // The badge is about 2 KB. It is only ever an <img> source, where an SVG
    // can't run scripts or load anything else.
    if (svg.includes("<svg") && svg.length < 20_000) {
      cacheLife("hours");
      return `data:image/svg+xml,${encodeURIComponent(svg)}`;
    }
  } catch {
    // Unreachable or too slow: fall through to the plain link.
  }
  cacheLife("minutes");
  return null;
}

/** "Find us on Product Hunt", linking to Footfall's page there. Renders nothing on other people's copies. */
export async function ProductHuntBadge({ className = "" }: { className?: string }) {
  if (!PRODUCT_HUNT) return null;
  const { postId, url, label } = PRODUCT_HUNT;
  const [light, dark] = await Promise.all([badgeImage(postId, "light"), badgeImage(postId, "dark")]);
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-block rounded-[10px] ${className}`}
    >
      {light ? (
        <picture>
          {dark ? <source srcSet={dark} media="(prefers-color-scheme: dark)" /> : null}
          {/* A plain <img>: next/image has nothing to optimise in a 2 KB SVG that is already in the page. */}
          <img src={light} alt={label} width={WIDTH} height={HEIGHT} className="block" />
        </picture>
      ) : (
        <span className="flex h-[54px] items-center rounded-[10px] border border-line px-4 text-sm font-medium text-ink-2 hover:text-ink">
          Find us on Product Hunt
        </span>
      )}
    </a>
  );
}

/**
 * Product Hunt's embed card: logo, name, tagline and a button to our page
 * there. Their version is a fixed white box that loads the logo from their
 * image servers; this one uses the site's colours and draws the logo itself,
 * so it works in dark mode and loads nothing from anyone else.
 */
export function ProductHuntCard({ className = "" }: { className?: string }) {
  if (!PRODUCT_HUNT) return null;
  return (
    <div className={`max-w-[500px] rounded-xl border border-line bg-surface p-5 shadow-sm ${className}`}>
      <div className="flex items-center gap-3">
        {/* The same drawing as src/app/icon.svg. */}
        <svg viewBox="0 0 32 32" className="size-16 shrink-0" aria-hidden>
          <rect width="32" height="32" rx="6" fill="#257de0" />
          <ellipse cx="10.7" cy="20" rx="4.3" ry="6.1" fill="#fff" />
          <ellipse cx="21.3" cy="12" rx="4.3" ry="6.1" fill="#fff" fillOpacity="0.6" />
        </svg>
        <div className="min-w-0">
          <p className="truncate text-lg leading-snug font-semibold">{APP_NAME}</p>
          <p className="mt-1 line-clamp-2 text-sm text-ink-2">{PRODUCT_HUNT.tagline}</p>
        </div>
      </div>
      <a
        href={PRODUCT_HUNT.cardUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex items-center gap-1 rounded-full bg-[#ff6154] px-4 py-2 font-semibold text-white hover:bg-[#f04e41]"
      >
        Check it out on Product Hunt <span aria-hidden>→</span>
      </a>
    </div>
  );
}

import type { Metadata } from "next";
import {
  BarChart3,
  Cookie,
  Database,
  Feather,
  MousePointerClick,
  Route,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { DemoLink } from "@/components/demo-link";
import { ProductHuntBadge, ProductHuntCard } from "@/components/product-hunt-badge";
import { sourceGoal } from "@/components/self-tracking";
import { CodeBlock } from "@/components/snippet";
import { ButtonLink } from "@/components/ui";
import {
  APP_DESCRIPTION,
  APP_NAME,
  APP_TAGLINE,
  AUTHOR,
  DEMO_ENABLED,
  PRODUCT_HUNT,
  PUBLIC_URL,
  SIGNUPS_OPEN,
  SOURCE_URL,
} from "@/lib/config";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** schema.org data so search engines know what Footfall is and who made it. */
function structuredData() {
  const person = {
    "@type": "Person",
    // Same id as the portfolio's own structured data, so both sites describe one person.
    "@id": `${AUTHOR.url}/#person`,
    name: AUTHOR.name,
    url: AUTHOR.url,
    jobTitle: AUTHOR.role,
    sameAs: [AUTHOR.github, AUTHOR.linkedin],
  };
  const license = "https://www.gnu.org/licenses/agpl-3.0.html";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${PUBLIC_URL}/#website`,
        url: PUBLIC_URL,
        name: APP_NAME,
        description: APP_DESCRIPTION,
        inLanguage: "en",
        publisher: { "@id": person["@id"] },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${PUBLIC_URL}/#app`,
        name: APP_NAME,
        url: PUBLIC_URL,
        description: APP_DESCRIPTION,
        image: `${PUBLIC_URL}/opengraph-image.jpg`,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "Web analytics",
        operatingSystem: "Web",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: [
          "No cookies and no personal data",
          "1.3 KB tracking script",
          "Single-page app support",
          "Custom events and goals",
          "Outbound link tracking",
          "Live visitor count",
          "Public dashboards",
        ],
        license,
        author: person,
        ...(SOURCE_URL ? { sameAs: [SOURCE_URL] } : {}),
      },
      ...(SOURCE_URL
        ? [
            {
              "@type": "SoftwareSourceCode",
              "@id": `${PUBLIC_URL}/#source`,
              name: `${APP_NAME} source code`,
              codeRepository: SOURCE_URL,
              programmingLanguage: ["TypeScript", "JavaScript"],
              runtimePlatform: "Node.js",
              license,
              author: { "@id": person["@id"] },
              targetProduct: { "@id": `${PUBLIC_URL}/#app` },
            },
          ]
        : []),
    ],
  };
}

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Cookie,
    title: "No cookies, no banner",
    body: "Nothing is stored in your visitors' browsers and no personal data is kept, so there's nothing to consent to.",
  },
  {
    icon: Feather,
    title: "1.3 KB, never in the way",
    body: "The script loads after your page, sends one tiny request per pageview, and can't break your site.",
  },
  {
    icon: Route,
    title: "Built for single-page apps",
    body: "Route changes in React, Next.js, Vue and friends are counted automatically. No router plugins.",
  },
  {
    icon: Timer,
    title: "Real time on page",
    body: "Visit duration counts only the time a tab was actually visible, not the time it sat in the background.",
  },
  {
    icon: MousePointerClick,
    title: "Goals and custom events",
    body: "Track signups, downloads or outbound links with one function call or a data attribute.",
  },
  {
    icon: BarChart3,
    title: "Filter by anything",
    body: "Click any page, source, country or browser to see every number for just that slice.",
  },
  {
    icon: Database,
    title: "Your database",
    body: "Runs on any Postgres. Your numbers stay with you, not in an ad company's data lake.",
  },
];

export default function LandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData()).replace(/</g, "\\u003c") }}
      />
      <section className="mx-auto max-w-6xl px-4 pt-20 pb-16 sm:pt-28">
        <p className="mb-4 text-sm font-medium text-accent">Privacy-friendly website analytics</p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          {APP_TAGLINE}
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-pretty text-ink-2">
          Footfall shows who visits your site, where they came from and what they read, using a 1.3 KB
          script. No cookies, no consent banner, and no personal data stored anywhere.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {SIGNUPS_OPEN ? (
            <ButtonLink href="/signup" className="h-11 px-5 text-base">
              Start for free
            </ButtonLink>
          ) : null}
          {DEMO_ENABLED ? (
            <DemoLink
              label="Try the demo"
              variant={SIGNUPS_OPEN ? "secondary" : "primary"}
              className="h-11 px-5 text-base"
            />
          ) : null}
          {SOURCE_URL ? (
            <ButtonLink
              href={SOURCE_URL}
              variant="secondary"
              className="h-11 px-5 text-base"
              {...sourceGoal(SOURCE_URL)}
            >
              View the source
            </ButtonLink>
          ) : null}
        </div>
        <ProductHuntBadge className="mt-8" />
        <div className="mt-12 max-w-2xl">
          <p className="mb-2 text-sm text-ink-2">The whole installation:</p>
          <CodeBlock code={`<script defer data-site="yoursite.com" src="${PUBLIC_URL}/script.js"></script>`} />
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-10 px-4 py-16 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title}>
              <Icon className="size-5 text-accent" aria-hidden />
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-ink-2">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">How visitors are counted</h2>
            <p className="mt-3 text-ink-2">
              Footfall never stores IP addresses or sets cookies. To tell visitors apart for a day, it
              hashes the visitor&apos;s IP address and browser with a random salt that changes every
              24 hours. The old salt is then deleted, so yesterday&apos;s ids can&apos;t be traced
              back to anyone, not even by us.
            </p>
            <p className="mt-3 text-ink-2">
              What&apos;s stored per pageview: the page, the referring site, the country, and the
              browser, OS and device type. That&apos;s it.
            </p>
          </div>
          <CodeBlock
            code={`visitor_id = sha256(
  daily_salt   // random, deleted after 24h
  + site_id
  + ip_address // used here, never stored
  + user_agent // used here, never stored
)`}
          />
        </div>
      </section>

      {PRODUCT_HUNT ? (
        <section className="mx-auto max-w-6xl px-4 pb-16">
          <ProductHuntCard />
        </section>
      ) : null}
    </>
  );
}

import type { Metadata } from "next";
import { CodeBlock } from "@/components/snippet";
import { PUBLIC_URL } from "@/lib/config";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Documentation",
  description:
    "Add Footfall to any website with one script tag. Track single-page apps, custom events and outbound links, exclude your own visits, and get past ad blockers.",
  path: "/docs",
});

const HOST = PUBLIC_URL;

const SECTIONS = [
  ["install", "Install"],
  ["spa", "Single-page apps"],
  ["events", "Custom events"],
  ["outbound", "Outbound links"],
  ["exclude", "Excluding your own visits"],
  ["proxy", "Getting past ad blockers"],
  ["options", "Script options"],
  ["data", "What's collected"],
  ["debug", "Troubleshooting"],
  ["self-host", "Self-hosting"],
] as const;

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mt-14 scroll-mt-20 text-xl font-semibold tracking-tight first:mt-0">
      {children}
    </h2>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-ink-2">{children}</p>;
}

function C({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-accent-wash px-1 py-0.5 font-mono text-[0.9em] text-ink">{children}</code>;
}

export default function DocsPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[200px_1fr]">
      <nav className="hidden lg:block">
        <ul className="sticky top-20 grid gap-1 text-sm">
          {SECTIONS.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="block rounded-md px-2 py-1 text-ink-2 hover:bg-accent-wash hover:text-ink">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <article className="min-w-0 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight">Documentation</h1>
        <P>Everything you need to add Footfall to a site and get accurate numbers out of it.</P>

        <H2 id="install">Install</H2>
        <P>
          Add your domain in the dashboard, then paste this into the <C>&lt;head&gt;</C> of every
          page. <C>defer</C> means it runs after your page has loaded, so it never slows it down.
        </P>
        <CodeBlock className="mt-4" code={`<script defer data-site="example.com" src="${HOST}/script.js"></script>`} />
        <P>
          In Next.js, put it in your root layout with <C>next/script</C>:
        </P>
        <CodeBlock
          className="mt-4"
          code={`import Script from "next/script";

<Script defer data-site="example.com" src="${HOST}/script.js" />`}
        />

        <H2 id="spa">Single-page apps</H2>
        <P>
          Nothing to do. The script listens for <C>history.pushState</C>, <C>replaceState</C> and{" "}
          <C>popstate</C>, so client-side route changes in React Router, Next.js, Vue Router, SvelteKit
          and others are counted as pageviews. Changes to only the query string or hash on the same
          path aren&apos;t counted twice.
        </P>

        <H2 id="events">Custom events</H2>
        <P>Count anything that matters to you (signups, downloads, purchases) as a goal.</P>
        <CodeBlock
          className="mt-4"
          code={`// anywhere after the script has loaded
footfall("Signup");
footfall("Signup", { props: { plan: "pro" } });
footfall("Download", { callback: () => (location.href = "/file.pdf") });`}
        />
        <P>
          Calling <C>footfall()</C> before the script loads? Add this one-liner above the script tag
          and calls are queued until it&apos;s ready:
        </P>
        <CodeBlock
          className="mt-4"
          code={`<script>window.footfall=window.footfall||function(){(window.footfall.q=window.footfall.q||[]).push(arguments)}</script>`}
        />
        <P>Or skip JavaScript entirely and tag the element:</P>
        <CodeBlock className="mt-4" code={`<button data-footfall-event="Signup">Create account</button>`} />
        <P>Events show up under Goals with unique visitors and conversion rate.</P>

        <H2 id="outbound">Outbound links</H2>
        <P>
          Add <C>data-outbound-links</C> to the script tag to record clicks on links to other sites
          as an <C>Outbound Link</C> event, with the link in its props.
        </P>

        <H2 id="exclude">Excluding your own visits</H2>
        <P>
          Visits from <C>localhost</C> are ignored by default. To ignore your own visits on the live
          site, run this once in your browser&apos;s console on that site:
        </P>
        <CodeBlock className="mt-4" code={`localStorage.footfall_ignore = "true"`} />

        <H2 id="proxy">Getting past ad blockers</H2>
        <P>
          Some ad blockers block third-party analytics scripts. Serving the script and the event
          endpoint from your own domain avoids that. In Next.js:
        </P>
        <CodeBlock
          className="mt-4"
          code={`// next.config.ts
async rewrites() {
  return [
    { source: "/stats/js/script.js", destination: "${HOST}/script.js" },
    { source: "/stats/api/event", destination: "${HOST}/api/event" },
  ];
}

// then
<script defer data-site="example.com" data-api="/stats/api/event" src="/stats/js/script.js"></script>`}
        />
        <P>
          Whatever proxy you use must pass the visitor&apos;s IP address on in{" "}
          <C>X-Forwarded-For</C>. If it doesn&apos;t, every visitor looks like your server and is
          counted as one person. Check a few visits after setting it up.
        </P>

        <H2 id="options">Script options</H2>
        <div className="mt-4 overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-ink-2">
              <tr>
                <th className="px-3 py-2 font-medium">Attribute</th>
                <th className="px-3 py-2 font-medium">What it does</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["data-site", "The domain you added in Footfall. Defaults to the page's hostname without www."],
                ["data-api", "Where to send events. Defaults to /api/event on the script's origin."],
                ["data-allow-localhost", "Also record visits on localhost, for testing."],
                ["data-outbound-links", "Record clicks on links to other sites."],
              ].map(([attr, desc]) => (
                <tr key={attr} className="border-t border-line">
                  <td className="px-3 py-2 align-top font-mono text-[13px]">{attr}</td>
                  <td className="px-3 py-2 text-ink-2">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <H2 id="data">What&apos;s collected</H2>
        <P>
          Per event: the page path (no query string), the referring site (origin and path only),
          UTM parameters, country (from your host&apos;s geo header), browser, OS, device type, and
          for engagement pings the visible time on the page. No IP addresses, cookies, full user
          agents or anything else that identifies a person are stored.
        </P>
        <P>
          Visitors are told apart with a hash of a daily salt, the site, the IP address and the user
          agent. The salt is replaced every day and the old one deleted, so a visitor id is only
          meaningful for one day. That means a person who visits on Monday and Tuesday is counted
          once each day: unique visitors over several days are approximate, like every cookieless
          tool.
        </P>

        <H2 id="debug">Troubleshooting</H2>
        <P>
          Open your browser&apos;s network tab and look for the request to <C>/api/event</C>. The{" "}
          <C>X-Footfall-Result</C> response header says what happened:
        </P>
        <ul className="mt-3 grid gap-1 text-sm text-ink-2">
          <li><C>accepted</C>: recorded.</li>
          <li><C>unknown-site</C>: <C>data-site</C> doesn&apos;t match a domain you&apos;ve added.</li>
          <li><C>host-mismatch</C>: the page&apos;s hostname isn&apos;t that domain or one of its subdomains.</li>
          <li><C>ignored-bot</C>: the user agent looks like a crawler or headless browser.</li>
          <li><C>rate-limited</C>: more than 120 events a minute from one address.</li>
        </ul>
        <P>
          No request at all? The script logs why it skipped an event to the console at debug level,
          for example on localhost.
        </P>

        <H2 id="self-host">Self-hosting</H2>
        <P>
          Footfall is a Next.js app backed by Postgres. Locally it uses an embedded Postgres
          (PGlite), so <C>npm run dev</C> works with nothing installed. In production, set{" "}
          <C>DATABASE_URL</C> to any Postgres 14+ (Neon, Supabase, RDS…), run{" "}
          <C>npm run db:migrate</C> once, and deploy. Set <C>DISABLE_SIGNUP=true</C> after creating
          your account to keep the instance to yourself. See the README for details.
        </P>
      </article>
    </div>
  );
}

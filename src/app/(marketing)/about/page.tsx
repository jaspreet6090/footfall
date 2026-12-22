import type { Metadata } from "next";
import { Briefcase, FolderGit2, Globe, Mail } from "lucide-react";
import { A, H2, List, P, ProsePage, Strong } from "@/components/prose";
import { AUTHOR, COPYRIGHT, LICENSE_NAME, SOURCE_URL } from "@/lib/config";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description:
    "Footfall is free, open-source, privacy-friendly website analytics, designed and developed by Jaspreet Singh, a Full Stack Engineer.",
  path: "/about",
});

const LINKS = [
  { href: AUTHOR.url, label: "Portfolio", value: new URL(AUTHOR.url).host, icon: Globe },
  { href: AUTHOR.github, label: "GitHub", value: AUTHOR.github.replace("https://", ""), icon: FolderGit2 },
  { href: AUTHOR.linkedin, label: "LinkedIn", value: AUTHOR.linkedin.replace("https://www.", ""), icon: Briefcase },
  { href: `mailto:${AUTHOR.email}`, label: "Email", value: AUTHOR.email, icon: Mail },
];

export default function AboutPage() {
  return (
    <ProsePage
      title="About Footfall"
      intro={
        <>
          Footfall is privacy-friendly website analytics: one small script, no cookies, no
          personal data, and the numbers that actually help you understand your site.
        </>
      }
    >
      <H2 id="why">Why it exists</H2>
      <P>
        Most analytics tools follow people around: cookies, fingerprints, profiles shared with ad
        networks, and a consent banner in front of every page. Most site owners don&apos;t need
        any of that. They want to know how many people came, where from, what they read, and
        whether it&apos;s growing.
      </P>
      <P>
        Footfall answers those questions and nothing more. It counts unique visitors with a hash
        that changes every day, so nobody can be followed from one day to the next, and it never
        stores an IP address.
      </P>

      <H2 id="what">What&apos;s inside</H2>
      <List>
        <li>A 1.3 KB tracking script with no dependencies, which counts single-page app navigation too.</li>
        <li>An ingest endpoint that drops bots, limits abuse and keeps no personal data.</li>
        <li>
          A dashboard with sources, pages, countries, devices, campaigns and goals, where one click
          filters everything.
        </li>
        <li>Built with Next.js, React, TypeScript, Tailwind CSS and PostgreSQL.</li>
      </List>

      <H2 id="author">Who made it</H2>
      <div className="mt-4 rounded-xl border border-line bg-surface p-6">
        <p className="text-lg font-semibold">{AUTHOR.name}</p>
        <p className="text-sm text-ink-2">{AUTHOR.role}</p>
        <p className="mt-4 leading-relaxed text-ink-2">
          Footfall was designed and developed by {AUTHOR.name}: the product, the tracking script,
          the dashboard and everything in between.
        </p>
        <ul className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          {LINKS.map(({ href, label, value, icon: Icon }) => (
            <li key={label}>
              <a
                href={href}
                className="flex items-center gap-3 rounded-lg border border-line px-3 py-2 hover:border-accent/50"
              >
                <Icon className="size-4 shrink-0 text-ink-2" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-xs text-ink-2">{label}</span>
                  <span className="block truncate text-ink">{value}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <H2 id="license">License</H2>
      <P>
        {COPYRIGHT}. {AUTHOR.name} is the original author and copyright holder of Footfall.
      </P>
      <List>
        <li>
          <Strong>The app</Strong> is open source under the GNU Affero General Public License v3.0
          ({LICENSE_NAME}). You can use, study, change and share it. If you distribute it, or run a
          modified version as a service for others, you must keep the copyright notices and
          release your changes under the same license.
        </li>
        <li>
          <Strong>The tracking script</Strong> is also available under the MIT License, so any
          website can embed it freely.
        </li>
        <li>
          <Strong>Commercial license:</Strong> to use Footfall without the AGPL&apos;s conditions,
          email <A href={`mailto:${AUTHOR.email}`}>{AUTHOR.email}</A>.
        </li>
      </List>
      {SOURCE_URL ? (
        <P>
          The source code is on <A href={SOURCE_URL}>GitHub</A>.
        </P>
      ) : null}
    </ProsePage>
  );
}

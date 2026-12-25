import { HoverLink } from "@/components/hover-link";
import { sourceGoal } from "@/components/self-tracking";
import { Logo } from "@/components/ui";
import { AUTHOR, CONTACT_ENABLED, COPYRIGHT, LICENSE_NAME, SOURCE_URL } from "@/lib/config";

const LEGAL = [
  { href: "/privacy", label: "Privacy" },
  { href: "/cookies", label: "Cookies" },
  { href: "/terms", label: "Terms" },
];

const link = "text-ink-2 hover:text-ink";

function DevelopedBy() {
  return (
    <p>
      Developed by{" "}
      <a href={AUTHOR.url} className="font-medium text-ink underline-offset-4 hover:underline">
        {AUTHOR.name}
      </a>
    </p>
  );
}

/** Footer for the public pages: home, docs, about and the legal pages. */
export function SiteFooter() {
  const product = [
    { href: "/docs", label: "Docs" },
    { href: "/about", label: "About" },
    ...(CONTACT_ENABLED ? [{ href: "/contact", label: "Contact" }] : []),
    ...(SOURCE_URL ? [{ href: SOURCE_URL, label: "Source code" }] : []),
  ];
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-10 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-8">
          <div className="max-w-xs">
            <Logo className="text-ink" />
            <p className="mt-3 text-ink-2">
              Privacy-friendly website analytics. No cookies. No personal data.
            </p>
          </div>
          <nav aria-label="Footer" className="flex gap-16">
            <FooterGroup title="Product" links={product} />
            <FooterGroup title="Legal" links={LEGAL} />
          </nav>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-ink-2">
          <p>
            {COPYRIGHT}. Open source under the{" "}
            <HoverLink href="/about#license" className="underline underline-offset-4 hover:text-ink">
              {LICENSE_NAME}
            </HoverLink>{" "}
            license.
          </p>
          <DevelopedBy />
        </div>
      </div>
    </footer>
  );
}

function FooterGroup({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="font-medium text-ink">{title}</p>
      <ul className="mt-3 grid gap-2">
        {links.map((l) => (
          <li key={l.href}>
            {l.href.startsWith("/") ? (
              <HoverLink href={l.href} className={link}>
                {l.label}
              </HoverLink>
            ) : (
              <a href={l.href} className={link} {...sourceGoal(l.href)}>
                {l.label}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One-line footer for the app, sign-in pages and public dashboards. */
export function CompactFooter({ poweredBy = false }: { poweredBy?: boolean }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-ink-2">
        <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-1">
          {poweredBy ? (
            <HoverLink href="/" className="font-medium text-ink hover:underline">
              Analytics by Footfall
            </HoverLink>
          ) : (
            <span>{COPYRIGHT}</span>
          )}
          {[
            ...LEGAL,
            { href: "/about", label: "About" },
            ...(CONTACT_ENABLED ? [{ href: "/contact", label: "Contact" }] : []),
          ].map((l) => (
            <HoverLink key={l.href} href={l.href} className={link}>
              {l.label}
            </HoverLink>
          ))}
        </nav>
        <DevelopedBy />
      </div>
    </footer>
  );
}

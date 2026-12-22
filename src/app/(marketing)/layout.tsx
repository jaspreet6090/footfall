import Link from "next/link";
import Script from "next/script";
import { DemoButton } from "@/components/demo-button";
import { SiteFooter } from "@/components/site-footer";
import { ButtonLink, Logo } from "@/components/ui";
import { DEMO_ENABLED, SIGNUPS_OPEN } from "@/lib/config";

const selfTrackDomain = process.env.NEXT_PUBLIC_SELF_TRACK_DOMAIN;

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-page/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" aria-label="Footfall home">
            <Logo />
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <Link href="/docs" className="rounded-lg px-3 py-2 text-ink-2 hover:text-ink">
              Docs
            </Link>
            {DEMO_ENABLED ? (
              <DemoButton label="Demo" variant="ghost" className="hidden h-8 px-3 font-normal sm:inline-flex" />
            ) : null}
            <Link href="/login" className="rounded-lg px-3 py-2 text-ink-2 hover:text-ink">
              Sign in
            </Link>
            {SIGNUPS_OPEN ? (
              <ButtonLink href="/signup" className="ml-1 h-8 px-3">
                Get started
              </ButtonLink>
            ) : null}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <SiteFooter />
      {selfTrackDomain ? <Script src="/script.js" data-site={selfTrackDomain} /> : null}
    </>
  );
}

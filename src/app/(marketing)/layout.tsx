import { HoverLink } from "@/components/hover-link";
import { DemoLink } from "@/components/demo-link";
import { SelfTracking } from "@/components/self-tracking";
import { SiteFooter } from "@/components/site-footer";
import { ButtonLink, Logo } from "@/components/ui";
import { DEMO_ENABLED, SIGNUPS_OPEN } from "@/lib/config";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-page/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <HoverLink href="/" aria-label="Footfall home">
            <Logo />
          </HoverLink>
          <nav className="flex items-center gap-1 text-sm">
            <HoverLink href="/docs" className="rounded-lg px-3 py-2 text-ink-2 hover:text-ink">
              Docs
            </HoverLink>
            {DEMO_ENABLED ? (
              <DemoLink label="Demo" variant="ghost" className="hidden h-8 px-3 font-normal sm:inline-flex" />
            ) : null}
            <HoverLink href="/login" className="rounded-lg px-3 py-2 text-ink-2 hover:text-ink">
              Sign in
            </HoverLink>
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
      <SelfTracking />
    </>
  );
}

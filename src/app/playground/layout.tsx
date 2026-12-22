import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Logo } from "@/components/ui";
import { PlaygroundButtons } from "./buttons";

export const metadata: Metadata = { title: "Playground", robots: { index: false } };

/**
 * A tiny fake site for trying the real tracking script. The script reports to
 * a site named after this page's hostname (add "localhost" as a site locally;
 * `npm run db:seed` does that for you).
 */
export default function PlaygroundLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12">
      <Logo />
      <p className="mt-2 text-sm text-ink-2">
        Playground: a pretend site that loads the real tracking script. Move between pages, click
        the buttons, then check the dashboard.
      </p>
      <nav className="mt-6 flex gap-4 text-sm">
        <Link href="/playground" className="text-accent hover:underline">Home</Link>
        <Link href="/playground/pricing" className="text-accent hover:underline">Pricing</Link>
        <Link href="/playground/blog" className="text-accent hover:underline">Blog</Link>
        <a href="https://example.com/" className="text-accent hover:underline">Outbound link</a>
      </nav>
      <div className="mt-8 rounded-xl border border-line bg-surface p-6">{children}</div>
      <PlaygroundButtons />
      <Script src="/script.js" data-allow-localhost="" data-outbound-links="" />
    </div>
  );
}

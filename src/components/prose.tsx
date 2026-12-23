// Text building blocks for long-form pages (privacy, terms, about).
import { sourceGoal } from "@/components/self-tracking";
import { cn } from "@/lib/utils";

export function ProsePage({
  title,
  intro,
  updated,
  children,
}: {
  title: string;
  intro?: React.ReactNode;
  /** "Last updated" date, for legal pages. */
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
      {updated ? <p className="mt-3 text-sm text-ink-2">Last updated {updated}</p> : null}
      {intro ? <p className="mt-6 text-lg text-pretty text-ink-2">{intro}</p> : null}
      <div className="mt-4">{children}</div>
    </article>
  );
}

export function H2({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mt-12 scroll-mt-20 text-xl font-semibold tracking-tight">
      {children}
    </h2>
  );
}

export function P({ className, children }: { className?: string; children: React.ReactNode }) {
  return <p className={cn("mt-4 leading-relaxed text-pretty text-ink-2", className)}>{children}</p>;
}

export function List({ children }: { children: React.ReactNode }) {
  return <ul className="mt-4 grid list-disc gap-2 pl-5 leading-relaxed text-ink-2 marker:text-ink-2/60">{children}</ul>;
}

export function Strong({ children }: { children: React.ReactNode }) {
  return <strong className="font-medium text-ink">{children}</strong>;
}

export function Code({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[0.9em] text-ink">{children}</code>;
}

export function A({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="font-medium text-accent underline-offset-4 hover:underline"
      {...sourceGoal(href)}
    >
      {children}
    </a>
  );
}

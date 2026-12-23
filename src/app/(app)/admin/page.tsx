import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button, ButtonLink, Card, Input } from "@/components/ui";
import {
  countOpenMessages,
  getAccountTotals,
  listAccounts,
  listMessages,
  listUpdates,
  requireAdmin,
} from "@/lib/admin";
import { EMAIL_ENABLED } from "@/lib/config";
import { cn, formatNumber } from "@/lib/utils";
import { deleteMessage, setMessageResolved } from "./actions";
import { UpdateForm } from "./update-form";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const TABS = [
  { id: "accounts", label: "Accounts" },
  { id: "messages", label: "Messages" },
  { id: "updates", label: "Product updates" },
] as const;
type Tab = (typeof TABS)[number]["id"];

type Search = Promise<Record<string, string | string[] | undefined>>;

/** For whoever runs this Footfall: who signed up, what they wrote, and emails to them. */
export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl border border-line bg-surface" />}>
      <Admin searchParams={searchParams} />
    </Suspense>
  );
}

// Dates are shown in UTC so the page reads the same wherever the server runs.
const day = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const dayAndTime = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

async function Admin({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const raw = await searchParams;
  const tab: Tab = TABS.find((t) => t.id === raw.tab)?.id ?? "accounts";
  const q = typeof raw.q === "string" ? raw.q.slice(0, 100) : "";
  const openMessages = await countOpenMessages();

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
      <nav aria-label="Admin sections" className="mt-4 mb-6 flex gap-1 border-b border-line text-sm">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.id === "accounts" ? "/admin" : `/admin?tab=${t.id}`}
            aria-current={t.id === tab ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2",
              t.id === tab ? "border-accent font-medium text-ink" : "border-transparent text-ink-2 hover:text-ink",
            )}
          >
            {t.label}
            {t.id === "messages" && openMessages > 0 ? (
              <span className="ml-1.5 rounded-full bg-accent-wash px-1.5 py-0.5 text-xs font-medium text-accent">
                {openMessages}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>
      {tab === "accounts" ? <Accounts q={q} /> : tab === "messages" ? <Messages /> : <Updates />}
    </>
  );
}

// ---------------------------------------------------------------------------

async function Accounts({ q }: { q: string }) {
  const [totals, accounts] = await Promise.all([getAccountTotals(), listAccounts(q)]);
  const tiles = [
    { label: "Accounts", value: totals.accounts },
    { label: "New in 7 days", value: totals.newThisWeek },
    { label: "Added a site", value: totals.withSite },
    { label: "Receiving data", value: totals.receivingData },
    { label: "Want updates", value: totals.subscribers },
  ];

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {tiles.map((tile) => (
          <Card key={tile.label} className="p-4">
            <dt className="text-sm text-ink-2">{tile.label}</dt>
            <dd className="mt-1 text-2xl font-semibold">{formatNumber(tile.value)}</dd>
          </Card>
        ))}
      </dl>

      <form action="/admin" className="mt-6 flex max-w-md gap-2">
        <Input name="q" type="search" defaultValue={q} placeholder="Search by email or site domain" aria-label="Search accounts" />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      <Card className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-ink-2">
            <tr>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Joined</th>
              <th className="px-4 py-3 font-medium">Last sign-in</th>
              <th className="px-4 py-3 font-medium">Sites</th>
              <th className="px-4 py-3 font-medium">Updates</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {accounts.map((account) => (
              <tr key={account.id} className="align-top">
                <td className="px-4 py-3">
                  <a href={`mailto:${account.email}`} className="font-medium hover:underline">
                    {account.email}
                  </a>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-ink-2">{day.format(account.createdAt)}</td>
                <td className="px-4 py-3 whitespace-nowrap text-ink-2">
                  {account.lastSignInAt ? day.format(account.lastSignInAt) : "Unknown"}
                </td>
                <td className="px-4 py-3">
                  {account.sites === 0 ? (
                    <span className="text-ink-2">None yet</span>
                  ) : (
                    <>
                      <span>
                        {account.sites}, {account.activeSites} receiving data
                      </span>
                      <span className="block max-w-xs truncate text-xs text-ink-2" title={account.domains ?? ""}>
                        {account.domains}
                      </span>
                    </>
                  )}
                </td>
                <td className="px-4 py-3 text-ink-2">{account.productUpdates ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {accounts.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-ink-2">
            {q ? `No account matches “${q}”.` : "Nobody has signed up yet."}
          </p>
        ) : null}
      </Card>
      <p className="mt-3 text-xs text-ink-2">
        Newest first, up to 500. “Receiving data” means a site recorded a visit in the last 30 days.
        Dates are in UTC.
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------

async function Messages() {
  const messages = await listMessages();
  if (messages.length === 0) {
    return (
      <Card className="px-6 py-16 text-center text-sm text-ink-2">
        No messages yet. What people send through the{" "}
        <Link href="/contact" className="font-medium text-accent hover:underline">
          contact form
        </Link>{" "}
        shows up here.
      </Card>
    );
  }

  return (
    <ul className="grid gap-4">
      {messages.map((message) => {
        const done = message.resolvedAt !== null;
        const subject = encodeURIComponent("Re: your message to Footfall");
        return (
          <li key={message.id}>
            <Card className={cn("p-5", done && "opacity-70")}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="text-sm font-medium break-all">
                  {message.name ? `${message.name} · ` : ""}
                  {message.email}
                  {message.userId ? <span className="ml-2 font-normal text-ink-2">has an account</span> : null}
                </p>
                <p className="text-xs text-ink-2">
                  {dayAndTime.format(message.createdAt)} UTC{done ? " · done" : ""}
                </p>
              </div>
              <p className="mt-3 text-sm leading-relaxed break-words whitespace-pre-wrap">{message.body}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <ButtonLink
                  href={`mailto:${message.email}?subject=${subject}`}
                  variant="secondary"
                  className="h-8 px-3"
                >
                  Reply by email
                </ButtonLink>
                <form action={setMessageResolved}>
                  <input type="hidden" name="id" value={message.id} />
                  <input type="hidden" name="resolved" value={String(!done)} />
                  <Button type="submit" variant="ghost" className="h-8 px-3">
                    {done ? "Reopen" : "Mark as done"}
                  </Button>
                </form>
                <form action={deleteMessage}>
                  <input type="hidden" name="id" value={message.id} />
                  <Button type="submit" variant="ghost" className="h-8 px-3">
                    Delete
                  </Button>
                </form>
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

// ---------------------------------------------------------------------------

async function Updates() {
  const [totals, sent] = await Promise.all([getAccountTotals(), listUpdates()]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card className="p-6">
        <h2 className="font-semibold">Send a product update</h2>
        <p className="mt-1 mb-4 text-sm text-ink-2">
          Goes only to people who asked for updates, never to everyone with an account.
        </p>
        {EMAIL_ENABLED ? (
          <UpdateForm subscribers={totals.subscribers} />
        ) : (
          <p className="rounded-lg border border-line bg-accent-wash px-3 py-2 text-sm">
            Email isn&apos;t set up on this server. Set <code>RESEND_API_KEY</code> and{" "}
            <code>EMAIL_FROM</code>, then redeploy.
          </p>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="font-semibold">Sent</h2>
        {sent.length === 0 ? (
          <p className="mt-3 text-sm text-ink-2">Nothing sent yet.</p>
        ) : (
          <ul className="mt-3 grid gap-4 text-sm">
            {sent.map((update) => (
              <li key={update.id}>
                <p className="font-medium break-words">{update.subject}</p>
                <p className="text-xs text-ink-2">
                  {dayAndTime.format(update.createdAt)} UTC · sent to {formatNumber(update.recipients)}
                  {update.failed > 0 ? ` · ${formatNumber(update.failed)} failed` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

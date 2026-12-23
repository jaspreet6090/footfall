import type { Metadata } from "next";
import Link from "next/link";
import { A, Code, H2, P, ProsePage } from "@/components/prose";
import { CodeBlock } from "@/components/snippet";
import { AUTHOR, EMAIL_ENABLED, LEGAL_UPDATED, PUBLIC_URL } from "@/lib/config";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Cookie policy",
  description:
    `Footfall's tracking script sets no cookies, so your site needs no cookie banner for it. Footfall's own site sets ${
      EMAIL_ENABLED ? "two cookies, only when you sign in or create an account" : "one cookie, only when you sign in"
    }.`,
  path: "/cookies",
});

const HOST = new URL(PUBLIC_URL).host;

const COOKIES = [
  {
    name: "ff_session",
    purpose:
      "Keeps you signed in. It holds a random token; our database stores only a hash of it.",
    when: "When you sign in or create an account",
    expires: "When you sign out, or after 30 days",
  },
  // Only where sign-up confirms the address with an emailed code.
  ...(EMAIL_ENABLED
    ? [
        {
          name: "ff_signup",
          purpose:
            "Remembers which browser is creating an account while you fetch the code we emailed you. It holds a random token; our database stores only a hash of it.",
          when: "When you send the sign-up form",
          expires: "When you enter the code or start again, or after 24 hours",
        },
      ]
    : []),
];
const SEVERAL = COOKIES.length > 1;

export default function CookiesPage() {
  return (
    <ProsePage
      title="Cookie policy"
      updated={LEGAL_UPDATED}
      intro={
        <>
          The short version: the Footfall tracking script sets no cookies at all, and {HOST} sets{" "}
          {SEVERAL
            ? "two cookies, only when you sign in or create an account."
            : "a single cookie, only when you sign in."}
        </>
      }
    >
      <H2 id="tracker">On websites that use Footfall</H2>
      <P>
        The tracking script doesn&apos;t set cookies and doesn&apos;t store anything in the
        visitor&apos;s browser: no local storage, no session storage, no identifiers of any kind.
        Adding Footfall to a website adds no cookies to it.
      </P>
      <P>
        The script reads one local storage entry, <Code>footfall_ignore</Code>, which only exists
        if a website owner sets it in their own browser to leave their visits out of the
        statistics.
      </P>

      <H2 id="this-site">On {HOST}</H2>
      <P>
        Nothing is set while you browse these pages or the demo.{" "}
        {SEVERAL
          ? "When you sign in or create an account, we set these strictly necessary, first-party cookies:"
          : "When you sign in, we set one strictly necessary, first-party cookie:"}
      </P>
      <div className="mt-4 overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-ink-2">
            <tr>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Purpose</th>
              <th className="px-3 py-2 font-medium">Set</th>
              <th className="px-3 py-2 font-medium">Removed</th>
            </tr>
          </thead>
          <tbody>
            {COOKIES.map((c) => (
              <tr key={c.name} className="border-t border-line align-top">
                <td className="px-3 py-2 font-mono text-[13px] text-ink">{c.name}</td>
                <td className="px-3 py-2 text-ink-2">{c.purpose}</td>
                <td className="px-3 py-2 text-ink-2">{c.when}</td>
                <td className="px-3 py-2 text-ink-2">{c.expires}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <P>
        {SEVERAL ? "They can't" : "It can't"} be read by scripts on the page (<Code>HttpOnly</Code>),{" "}
        {SEVERAL ? "are" : "is"} only sent over HTTPS (<Code>Secure</Code>) and {SEVERAL ? "are" : "is"} never
        shared with anyone. There are no advertising, social media or third-party cookies. Because{" "}
        {SEVERAL
          ? "these cookies are needed for signing in and creating an account to work"
          : "this cookie is needed for signing in to work"}
        , we don&apos;t ask for consent first, and there is no cookie banner.
      </P>

      <H2 id="control">Blocking cookies</H2>
      <P>
        You can block or delete cookies in your browser&apos;s settings. Footfall&apos;s
        statistics keep working either way, but if you block <Code>ff_session</Code> you
        won&apos;t be able to stay signed in
        {SEVERAL ? (
          <>
            , and without <Code>ff_signup</Code> you can&apos;t finish creating an account
          </>
        ) : null}
        .
      </P>

      <H2 id="site-owners">For website owners</H2>
      <P>
        Footfall doesn&apos;t need a cookie banner on your site. You should still mention it in
        your privacy policy. You could write:
      </P>
      <CodeBlock
        className="mt-4"
        code={`We count visits with Footfall, a privacy-friendly analytics tool. It doesn't use cookies or store personal data such as IP addresses. Learn more: ${PUBLIC_URL}/privacy`}
      />
      <P>
        See the{" "}
        <Link href="/privacy" className="font-medium text-accent underline-offset-4 hover:underline">
          privacy policy
        </Link>{" "}
        for exactly what is recorded. Questions: <A href={`mailto:${AUTHOR.email}`}>{AUTHOR.email}</A>.
      </P>
    </ProsePage>
  );
}

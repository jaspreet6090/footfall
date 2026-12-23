import type { Metadata } from "next";
import Link from "next/link";
import { A, Code, H2, List, P, ProsePage, Strong } from "@/components/prose";
import {
  AUTHOR,
  CONTACT_ENABLED,
  EMAIL_ENABLED,
  LEGAL_UPDATED,
  PUBLIC_URL,
  SOURCE_URL,
} from "@/lib/config";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Privacy policy",
  description:
    "What data Footfall handles for site owners and for the visitors to their sites: no cookies, no IP addresses stored, and nothing sold or shared.",
  path: "/privacy",
});

const HOST = new URL(PUBLIC_URL).host;

export default function PrivacyPage() {
  return (
    <ProsePage
      title="Privacy policy"
      updated={LEGAL_UPDATED}
      intro={
        <>
          Footfall is website analytics that doesn&apos;t track people. This policy explains what
          the hosted service at {HOST} handles for two groups: people who use Footfall to measure
          their websites, and the visitors to those websites.
        </>
      }
    >
      <H2 id="who">Who runs Footfall</H2>
      <P>
        Footfall is designed, developed and operated by {AUTHOR.name} (&ldquo;we&rdquo;,
        &ldquo;us&rdquo;). For anything about privacy, email{" "}
        <A href={`mailto:${AUTHOR.email}`}>{AUTHOR.email}</A>.
      </P>

      <H2 id="visitors">Visitors to websites that use Footfall</H2>
      <P>
        When you visit a website that uses Footfall, its tracking script sends us a short message
        for each page you view. We never set cookies on your device, never store anything in your
        browser, and never follow you from one website to another or from one day to the next.
      </P>
      <P>For each page view or event, we record:</P>
      <List>
        <li>the page address, without the query string;</li>
        <li>the website that linked to it (its address without the query string);</li>
        <li>campaign tags in the link (<Code>utm_source</Code>, <Code>utm_medium</Code> and so on);</li>
        <li>your country, looked up from your IP address by our hosting provider;</li>
        <li>your browser, operating system and device type (desktop, mobile or tablet);</li>
        <li>how long the page was visible;</li>
        <li>for custom events, the event name and any details the website owner chose to send.</li>
      </List>
      <P>
        <Strong>Your IP address and full browser string are never stored.</Strong> We use them
        for a moment, in memory, for two things:
      </P>
      <List>
        <li>
          To tell visitors apart without identifying them, we combine them with the website and a
          random value that changes every day, and keep only a one-way hash of the result. The
          random value is deleted the next day, after which nobody, including us, can link that
          hash back to an IP address or to the same visitor on another day.
        </li>
        <li>To limit abuse, we count requests per IP address in memory for up to one minute.</li>
      </List>
      <P>
        Traffic from known bots and automated browsers is discarded. Because we keep nothing that
        identifies you, we can&apos;t look up, export or delete data about you in particular.
      </P>
      <P>
        The owner of each website decides to use Footfall and is responsible for telling its
        visitors about it. We process this data only on their behalf, only to show them their
        statistics, and we never sell it, share it or use it for advertising.
      </P>

      <H2 id="accounts">People with a Footfall account</H2>
      <P>When you create an account, we store:</P>
      <List>
        <li>your email address;</li>
        <li>your password, as a salted scrypt hash (never the password itself);</li>
        <li>when you last signed in;</li>
        {EMAIL_ENABLED ? <li>whether you asked for product update emails;</li> : null}
        <li>the websites you add: their domain, name, time zone and whether their dashboard is public;</li>
        <li>the statistics collected for those websites, as described above.</li>
      </List>
      <P>
        While you&apos;re signed in, a single cookie keeps you signed in; see the{" "}
        <Link href="/cookies" className="font-medium text-accent underline-offset-4 hover:underline">
          cookie policy
        </Link>
        . To protect accounts, failed sign-ins are counted per email address in memory for 15
        minutes.
      </P>
      {EMAIL_ENABLED ? (
        <P>
          We use your email address to run your account, to send you a code that confirms the
          address when you sign up, to send you one welcome email, to send you a link to reset your
          password when you ask for one, and to tell you about important changes to the service. A sign-up whose code is never entered creates no account, and
          what was typed in is deleted within a day. We send product update
          emails only if you ask for them, when you sign up or later on your account page, and
          every one has a link that stops them at once. We don&apos;t send any other marketing
          email, and we never give your address to advertisers.
        </P>
      ) : (
        <P>
          We use your email address only to run your account and to tell you about important
          changes to the service. We don&apos;t send marketing email.
        </P>
      )}

      {CONTACT_ENABLED ? (
        <>
          <H2 id="contact-form">Messages you send us</H2>
          <P>
            When you write to us through the{" "}
            <Link href="/contact" className="font-medium text-accent underline-offset-4 hover:underline">
              contact page
            </Link>
            , we store your email address, your name if you give one, and your message, so that we
            can answer. If you&apos;re signed in, the message is linked to your account. To limit
            abuse, messages are counted per IP address in memory for one hour.
          </P>
        </>
      ) : null}

      <H2 id="our-site">Footfall&apos;s own website</H2>
      <P>
        We may count visits to these pages with Footfall itself, under exactly the rules above.
        There are no other analytics tools, advertising or tracking pixels on this site.
      </P>

      <H2 id="providers">Where data is stored</H2>
      <P>
        Footfall runs on Vercel and stores its data in a managed PostgreSQL database. These
        providers may process data in other countries, including the United States, and our
        hosting provider keeps standard request logs, which include IP addresses, for a limited
        time for security and troubleshooting.{" "}
        {EMAIL_ENABLED ? (
          <>
            Our emails are delivered by Resend, which receives the address and the content of each
            email we send. We don&apos;t use any other services that receive personal data.
          </>
        ) : (
          <>We don&apos;t use any other services that receive personal data.</>
        )}
      </P>

      <H2 id="retention">How long we keep data</H2>
      <List>
        <li>
          <Strong>Statistics:</Strong> until the website owner deletes the site, which removes all
          of its data at once, or their account is deleted.
        </li>
        <li>
          <Strong>The daily random value</Strong> used for visitor hashes: deleted the next day.
        </li>
        <li>
          <Strong>Account details:</Strong> until you ask us to delete your account.
        </li>
        <li>
          <Strong>Sign-in sessions:</Strong> until you sign out, or after 30 days.
        </li>
        {CONTACT_ENABLED ? (
          <li>
            <Strong>Messages from the contact page:</Strong> until we&apos;ve dealt with them, or
            sooner if you ask us to delete them.
          </li>
        ) : null}
      </List>

      <H2 id="rights">Your rights</H2>
      <P>
        If you have an account, you can ask us at any time for a copy of your data, to correct it,
        or to delete your account and everything in it. Email{" "}
        <A href={`mailto:${AUTHOR.email}`}>{AUTHOR.email}</A> from the address on your account and
        we&apos;ll reply within 30 days. You can delete individual sites yourself in their
        settings. If you visited a website that uses Footfall, contact that website&apos;s owner;
        as explained above, we hold nothing that identifies you.
      </P>

      <H2 id="security">Security</H2>
      <P>
        All traffic is encrypted with HTTPS. Passwords are hashed with scrypt, and the database
        stores only a hash of each sign-in token, so a copy of the database can&apos;t be used to
        sign in. Access to the production systems is limited to {AUTHOR.name}.
      </P>
      {SOURCE_URL ? (
        <P>
          Footfall is open source, so you can check all of this in{" "}
          <A href={SOURCE_URL}>its source code</A>.
        </P>
      ) : null}

      <H2 id="children">Children</H2>
      <P>Footfall accounts are not meant for anyone under 18.</P>

      <H2 id="changes">Changes to this policy</H2>
      <P>
        When we change this policy, we update the date at the top. If a change matters to account
        holders, we&apos;ll also tell them by email before it takes effect.
      </P>

      <H2 id="contact">Contact</H2>
      <P>
        {AUTHOR.name}, <A href={`mailto:${AUTHOR.email}`}>{AUTHOR.email}</A>.
      </P>
    </ProsePage>
  );
}

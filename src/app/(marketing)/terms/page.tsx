import type { Metadata } from "next";
import Link from "next/link";
import { A, H2, List, P, ProsePage } from "@/components/prose";
import { AUTHOR, LEGAL_UPDATED, LICENSE_NAME, PUBLIC_URL } from "@/lib/config";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Terms of service",
  description:
    "The terms for using the hosted Footfall analytics service at footfall.jaspreet.dev.",
  path: "/terms",
});

const HOST = new URL(PUBLIC_URL).host;

function Internal({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-medium text-accent underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}

export default function TermsPage() {
  return (
    <ProsePage
      title="Terms of service"
      updated={LEGAL_UPDATED}
      intro={
        <>
          These terms cover the hosted Footfall service at {HOST}, run by {AUTHOR.name}. By
          creating an account or using the service, you agree to them.
        </>
      }
    >
      <H2 id="service">1. The service</H2>
      <P>
        Footfall measures visits to websites without cookies or personal data. The hosted service
        is currently free. We may add, change or remove features, and we may limit or stop the
        service. Where we reasonably can, we&apos;ll tell account holders before making a change
        that affects them significantly.
      </P>

      <H2 id="account">2. Your account</H2>
      <P>
        Use an email address you control and keep your password to yourself. You&apos;re
        responsible for what happens in your account. You must be at least 18 to create one.
      </P>

      <H2 id="use">3. Acceptable use</H2>
      <P>You agree to:</P>
      <List>
        <li>only add websites you own or are allowed to measure;</li>
        <li>
          tell your visitors you use Footfall, for example in your privacy policy (see the{" "}
          <Internal href="/cookies#site-owners">suggested wording</Internal>), and follow the
          privacy laws that apply to your website;
        </li>
        <li>
          not send personal data to Footfall, such as names, email addresses or user ids in custom
          event names or properties;
        </li>
        <li>
          not send fake or automated traffic, overload or disrupt the service, probe it for
          weaknesses without permission, or access other people&apos;s data;
        </li>
        <li>not use Footfall for anything unlawful.</li>
      </List>

      <H2 id="data">4. Your data</H2>
      <P>
        The statistics collected for your websites are yours. We process them only to provide the
        service, as described in the <Internal href="/privacy">privacy policy</Internal>. If you
        turn on a public dashboard, anyone with its link can see that site&apos;s statistics until
        you turn it off. Deleting a site deletes its statistics permanently.
      </P>

      <H2 id="demo">5. The demo</H2>
      <P>
        The demo dashboard is public and read-only. Its statistics are made up and are replaced
        regularly.
      </P>

      <H2 id="open-source">6. Open-source software</H2>
      <P>
        Footfall&apos;s source code was written by {AUTHOR.name}, who is its original author and
        keeps the copyright. The code is available under the {LICENSE_NAME} license, and the
        tracking script also under the MIT License (see <Internal href="/about#license">About</Internal>
        ). Those licenses govern copying, changing and running your own copy of the code. These
        terms govern only the hosted service at {HOST}.
      </P>

      <H2 id="ending">7. Ending your use</H2>
      <P>
        You can stop using Footfall at any time: delete your sites in their settings, and email us
        to delete your account. We may suspend or close accounts that break these terms or put the
        service or other users at risk.
      </P>

      <H2 id="warranty">8. No warranty</H2>
      <P>
        The service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without
        warranties of any kind. Analytics are estimates: ad blockers, bots and network problems
        mean some visits are never counted, and we don&apos;t promise the service will be
        uninterrupted or error-free.
      </P>

      <H2 id="liability">9. Limitation of liability</H2>
      <P>
        To the extent the law allows, {AUTHOR.name} is not liable for any indirect, incidental or
        consequential loss, or for lost profits, revenue or data, arising from your use of the
        service. Our total liability for any claim is limited to the amount you paid us for the
        service in the 12 months before the claim, which for the free service is zero.
      </P>

      <H2 id="changes">10. Changes to these terms</H2>
      <P>
        When we change these terms, we update the date at the top and tell account holders by email
        about significant changes before they take effect. Continuing to use the service after
        that means you accept the new terms.
      </P>

      <H2 id="law">11. Governing law</H2>
      <P>These terms are governed by the laws of India, and disputes go to the courts of India.</P>

      <H2 id="contact">12. Contact</H2>
      <P>
        {AUTHOR.name}, <A href={`mailto:${AUTHOR.email}`}>{AUTHOR.email}</A>.
      </P>
    </ProsePage>
  );
}

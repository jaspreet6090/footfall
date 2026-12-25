import { HoverLink } from "@/components/hover-link";
import { Suspense } from "react";
import { CompactFooter } from "@/components/site-footer";
import { Button, Logo } from "@/components/ui";
import { isAdmin } from "@/lib/admin";
import { getCurrentUser } from "@/lib/auth/session";
import { CONTACT_ENABLED, SIGNUPS_OPEN } from "@/lib/config";
import { logout } from "../(auth)/actions";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <HoverLink href="/sites" aria-label="Your sites">
            <Logo />
          </HoverLink>
          <Suspense fallback={null}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <Suspense fallback={null}>
        <DemoBanner />
      </Suspense>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <CompactFooter />
    </>
  );
}

async function DemoBanner() {
  const user = await getCurrentUser();
  if (!user?.isDemo) return null;
  return (
    <div className="border-b border-line bg-accent-wash">
      <p className="mx-auto max-w-6xl px-4 py-2 text-sm">
        You&apos;re looking around the demo account. Everything works except saving changes.
        {SIGNUPS_OPEN ? (
          <>
            {" "}
            <HoverLink href="/signup" className="font-medium text-accent hover:underline">
              Create your own account
            </HoverLink>{" "}
            to track your site.
          </>
        ) : null}
      </p>
    </div>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="flex items-center gap-3 text-sm">
      <HoverLink href="/docs" className="text-ink-2 hover:text-ink">
        Docs
      </HoverLink>
      {CONTACT_ENABLED ? (
        <HoverLink href="/contact" className="hidden text-ink-2 hover:text-ink sm:inline">
          Contact
        </HoverLink>
      ) : null}
      {isAdmin(user) ? (
        <HoverLink href="/admin" className="text-ink-2 hover:text-ink">
          Admin
        </HoverLink>
      ) : null}
      <HoverLink href="/account" title="Your account" className="text-ink-2 hover:text-ink">
        <span className="sm:hidden">Account</span>
        <span className="hidden sm:inline">{user.email}</span>
      </HoverLink>
      <form action={logout}>
        <Button variant="ghost" type="submit" className="h-8 px-3">
          Sign out
        </Button>
      </form>
    </div>
  );
}

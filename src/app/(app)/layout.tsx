import Link from "next/link";
import { Suspense } from "react";
import { CompactFooter } from "@/components/site-footer";
import { Button, Logo } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/session";
import { SIGNUPS_OPEN } from "@/lib/config";
import { logout } from "../(auth)/actions";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/sites" aria-label="Your sites">
            <Logo />
          </Link>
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
            <Link href="/signup" className="font-medium text-accent hover:underline">
              Create your own account
            </Link>{" "}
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
      <Link href="/docs" className="text-ink-2 hover:text-ink">
        Docs
      </Link>
      <span className="hidden text-ink-2 sm:inline">{user.email}</span>
      <form action={logout}>
        <Button variant="ghost" type="submit" className="h-8 px-3">
          Sign out
        </Button>
      </form>
    </div>
  );
}

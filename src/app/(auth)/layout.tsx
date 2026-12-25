import { HoverLink } from "@/components/hover-link";
import { SelfTracking } from "@/components/self-tracking";
import { CompactFooter } from "@/components/site-footer";
import { Card, Logo } from "@/components/ui";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-sm">
          <HoverLink href="/" className="mb-8 flex justify-center">
            <Logo className="text-lg" />
          </HoverLink>
          <Card className="p-6 shadow-sm">{children}</Card>
        </div>
      </main>
      <CompactFooter />
      <SelfTracking />
    </>
  );
}

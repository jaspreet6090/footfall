"use client";

import { Button } from "@/components/ui";

declare global {
  interface Window {
    footfall?: (name: string, options?: { props?: Record<string, string | number | boolean> }) => void;
  }
}

export function PlaygroundButtons() {
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <Button onClick={() => window.footfall?.("Signup", { props: { plan: "pro" } })}>
        Send &quot;Signup&quot; with JavaScript
      </Button>
      <Button variant="secondary" data-footfall-event="Newsletter">
        Send &quot;Newsletter&quot; with a data attribute
      </Button>
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { formatNumber } from "@/lib/utils";
import { useDashboard } from "./shell";

/**
 * Puts the dashboard's state in the browser tab, where it can be read while
 * working in another one: the site's name with its live visitor count as the
 * title, and a green dot on the icon while someone is on the site.
 */
export function LiveTab({ siteName, appName }: { siteName: string; appName: string }) {
  const { liveVisitors } = useDashboard();
  const online = liveVisitors > 0 ? `${formatNumber(liveVisitors)} online · ` : "";
  useDocumentTitle(`${online}${siteName} · ${appName}`);
  useIconDot(liveVisitors > 0);
  return null;
}

function useDocumentTitle(title: string) {
  useEffect(() => {
    let routeTitle = document.title;
    const apply = () => {
      if (document.title === title) return;
      routeTitle = document.title;
      document.title = title;
    };
    apply();
    // Next.js writes the route's own title again when its metadata arrives or
    // changes. Put ours back, and hand the route's title back on the way out.
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      document.title = routeTitle;
    };
  }, [title]);
}

const ICON_SIZE = 64;

/** The app icon with a "live" dot in its corner, as a PNG data URL. */
async function iconWithDot(): Promise<string | null> {
  const source = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  const ctx = document.createElement("canvas").getContext("2d");
  if (!source || !ctx) return null;
  const image = new Image();
  image.src = source.href;
  await image.decode();

  ctx.canvas.width = ctx.canvas.height = ICON_SIZE;
  // The touch icon is a full square; the tab icon has rounded corners.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, ICON_SIZE, ICON_SIZE, ICON_SIZE / 4);
  ctx.clip();
  ctx.drawImage(image, 0, 0, ICON_SIZE, ICON_SIZE);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(ICON_SIZE - 17, ICON_SIZE - 17, 14, 0, 2 * Math.PI);
  ctx.fillStyle = "#22c55e";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  return ctx.canvas.toDataURL("image/png");
}

let dotIcon: Promise<string | null> | undefined;

const ICON_ATTRIBUTES = ["href", "type", "sizes"] as const;

function useIconDot(show: boolean) {
  useEffect(() => {
    if (!show) return;
    let cancelled = false;
    let observer: MutationObserver | undefined;
    const originals = new Map<HTMLLinkElement, (string | null)[]>();

    (dotIcon ??= iconWithDot().catch(() => null)).then((url) => {
      if (!url || cancelled) return;
      // Every icon the page declares is pointed at the dotted one, so whichever
      // the browser picked changes. The links stay in place: React owns them.
      const apply = () => {
        for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')) {
          if (originals.has(link)) continue;
          originals.set(link, ICON_ATTRIBUTES.map((name) => link.getAttribute(name)));
          link.setAttribute("href", url);
          link.setAttribute("type", "image/png");
          link.setAttribute("sizes", `${ICON_SIZE}x${ICON_SIZE}`);
        }
      };
      apply();
      // Moving to another page replaces the links with new ones: dot those too.
      observer = new MutationObserver(apply);
      observer.observe(document.head, { childList: true });
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      for (const [link, values] of originals) {
        ICON_ATTRIBUTES.forEach((name, i) => {
          const value = values[i];
          if (value === null) link.removeAttribute(name);
          else link.setAttribute(name, value);
        });
      }
    };
  }, [show]);
}

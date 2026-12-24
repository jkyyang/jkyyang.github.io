"use client";

import { useEffect } from "react";
import { service } from "@/data/aboutme";
import { visit } from "@/lib/visit";

const HOME = "jkyyang.github.io";

/** Tells Jack's own service that the page was opened, and how long it was in view each time it is left, and the nickname given in the game. The footer says so. Nothing is kept in the browser. */
export function Visit() {
  useEffect(() => {
    // Not on a test server.
    if (location.hostname !== HOME) return;
    visit.id = crypto.randomUUID();
    const from = document.referrer ? new URL(document.referrer).hostname : "";
    let seen = 0;
    let since: number | null = null;
    const send = () => {
      // A plain string needs no preflight. A failure is nobody's problem.
      const { id, name } = visit;
      const body = JSON.stringify({ id, source: from === HOME ? "" : from, seconds: Math.round(seen / 1000), name: name || undefined });
      fetch(`${service}/api/visits`, { method: "POST", body, keepalive: true, credentials: "omit" }).catch(() => {});
    };
    const onChange = () => {
      if (!document.hidden) {
        since ??= performance.now();
        return;
      }
      if (since === null) return;
      seen += performance.now() - since;
      since = null;
      send();
    };
    const start = () => {
      since = document.hidden ? null : performance.now();
      send();
      document.addEventListener("visibilitychange", onChange);
      window.addEventListener("visit", send);
    };
    // A page that Chrome loads ahead of a click is not a visit until it is shown. TypeScript doesn't know the property yet.
    if ("prerendering" in document && document.prerendering) document.addEventListener("prerenderingchange", start, { once: true });
    else start();
    return () => {
      document.removeEventListener("prerenderingchange", start);
      document.removeEventListener("visibilitychange", onChange);
      window.removeEventListener("visit", send);
    };
  }, []);
  return null;
}

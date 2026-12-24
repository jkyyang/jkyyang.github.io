"use client";

import { useState } from "react";

/** Discord has no page to link to, so a press copies the name. */
export function Discord({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(name);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button type="button" onClick={copy} aria-label={`Copy my Discord name, ${name}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/art/links/discord.svg" alt="" data-dark />
      <span role="status">{copied ? "Copied" : "Discord"}</span>
    </button>
  );
}

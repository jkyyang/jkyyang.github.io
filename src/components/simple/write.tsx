"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { aboutMe } from "@/data/aboutme";
import { sendMessage } from "@/lib/message";
import styles from "./simple.module.css";

/** A private message, as on the full page. */
export function Write() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const answer = useRef<HTMLParagraphElement>(null);

  // The pressed button leaves with the form.
  useEffect(() => {
    if (status === "sent") answer.current!.focus({ preventScroll: true });
  }, [status]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    try {
      await sendMessage(event.currentTarget);
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

  const busy = status === "sending";
  return (
    <form onSubmit={send} className={styles.write} data-sent={status === "sent" || undefined}>
      {status !== "sent" && (
        <>
          <label>
            Name
            <input name="name" autoComplete="name" required maxLength={100} disabled={busy} />
          </label>
          <label>
            Your email
            <input name="email" type="email" autoComplete="email" required maxLength={200} disabled={busy} />
          </label>
          <label>
            Message
            <textarea name="message" rows={3} required maxLength={5000} disabled={busy} />
          </label>
          {/* Hidden from people. Bots fill it in, and the service then drops the message. */}
          <input name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <button disabled={busy}>{busy ? "Sending…" : status === "failed" ? "Try again" : "Send"}</button>
        </>
      )}
      <p ref={answer} role="status" tabIndex={-1}>{status === "sent" ? "Sent. Thank you." : status === "failed" && `It wasn't sent. You can write to ${aboutMe.email}.`}</p>
    </form>
  );
}

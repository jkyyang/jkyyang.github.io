"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { service } from "@/data/aboutme";

type Status = "idle" | "sending" | "sent" | "failed";

const field =
  "mt-1 block w-full rounded-none bg-white px-3 py-2 text-base text-ink disabled:opacity-70";

/** Sends a private message. `npm run read` in the homepage-scores project shows them. */
export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [sender, setSender] = useState({ name: "", email: "" });
  const thanks = useRef<HTMLHeadingElement>(null);

  // The plane on this screen takes the message away, and is back for the next one.
  useEffect(() => {
    document.getElementById("contact")?.toggleAttribute("data-sent", status === "sent");
    if (status === "sent") thanks.current?.focus({ preventScroll: true });
  }, [status]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setStatus("sending");
    try {
      const response = await fetch(`${service}/api/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error(`form: ${response.status}`);
      setSender({ name: values.name.trim(), email: values.email.trim() });
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

  if (status === "sent")
    return (
      <div className="relative z-10 flex min-w-0 flex-col justify-center gap-4 break-words">
        <h3 ref={thanks} tabIndex={-1} className="text-2xl font-semibold outline-none">
          Thanks, {sender.name}
        </h3>
        <p>Your message was sent. Any reply will go to {sender.email}.</p>
        <button type="button" onClick={() => setStatus("idle")} className="h-11 self-start bg-ink px-5 font-semibold hover:bg-white hover:text-ink">
          Write another
        </button>
      </div>
    );

  return (
    <form onSubmit={send} className="flex flex-col">
      <fieldset disabled={status === "sending"} className="flex min-w-0 flex-1 flex-col gap-4">
        <legend className="sr-only">Send me a message</legend>
        <label htmlFor="name">
          Name
          <input id="name" name="name" autoComplete="name" required maxLength={100} className={field} />
        </label>
        <label htmlFor="email">
          Your email
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={200} className={field} />
        </label>
        <label htmlFor="message" className="flex flex-1 flex-col">
          Message
          <textarea id="message" name="message" rows={4} required maxLength={5000} className={`${field} flex-1 resize-none`} />
        </label>
        {/* Hidden from people. Bots fill it in, and the service then drops the message. */}
        <input name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <button className="h-11 self-start bg-ink px-5 font-semibold hover:bg-white hover:text-ink">
          {status === "sending" ? "Sending…" : "Send message"}
        </button>
      </fieldset>
      <p role="status" className="mt-2 min-h-7 font-medium">
        {status === "failed" && "Your message wasn't sent. Try again, or email me directly."}
      </p>
    </form>
  );
}

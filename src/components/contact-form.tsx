"use client";

import { useState, type FormEvent } from "react";
import { service } from "@/data/aboutme";

type Status = "idle" | "sending" | "sent" | "failed";

const field =
  "mt-1 block w-full rounded-none bg-white px-3 py-2 text-base text-ink disabled:opacity-70";

/** Sends a private message. `npm run read` in the homepage-scores project shows them. */
export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("sending");
    try {
      const response = await fetch(`${service}/api/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!response.ok) throw new Error(`form: ${response.status}`);
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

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
        {status === "sent" && "Message sent."}
        {status === "failed" && "Your message wasn't sent. Try again, or email me directly."}
      </p>
    </form>
  );
}

import { service } from "@/data/aboutme";

/** Sends what the form holds as a private message, and gives back who wrote it. Throws if it wasn't sent. */
export async function sendMessage(form: HTMLFormElement) {
  const { name, email, message, _gotcha } = Object.fromEntries(new FormData(form)) as Record<string, string>;
  const response = await fetch(`${service}/api/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, message, _gotcha }),
  });
  if (!response.ok) throw new Error(`form: ${response.status}`);
  return { name: name.trim(), email: email.trim() };
}

"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { aboutMe, service } from "@/data/aboutme";
import { vehicles } from "@/data/vehicles";
import { art, drive, whileSeen } from "@/lib/traffic";
import { Cities } from "./cities";
import styles from "./contact.module.css";

type Status = "idle" | "sending" | "sent" | "failed";

/** The whole fleet by where it runs, trains before planes. */
const fleet = [
  { place: "Canada", ids: ["via", "go", "ttc", "northlander", "rocky", "aircanada", "westjet", "porter"] },
  { place: "United States", ids: ["amtrak", "acela", "brightline", "united", "delta", "american", "alaska", "southwest"] },
  { place: "Asia", ids: ["ana", "jal", "korean", "singapore", "cathay", "chinaairlines", "eva", "starlux", "airchina", "sichuan"] },
  { place: "Freight and private", ids: ["cn", "cpkc", "bnsf", "up", "fedex", "ups", "cargojet", "jet-white", "jet-navy"] },
];
const order = fleet.flatMap(({ ids }) => ids);
const nameOf = (id: string) => vehicles.find((vehicle) => vehicle.id === id)!.name;
const flies = (id: string) => vehicles.some((vehicle) => vehicle.id === id && vehicle.kind === "plane");
const FIRST = "via";
const linkedin = aboutMe.links.find(({ icon }) => icon === "linkedin")!.url;

/** A private message, sent off with a train or plane of the visitor's choice. `npm run read` in the homepage-scores project shows it. */
export function Contact() {
  const [status, setStatus] = useState<Status>("idle");
  const [sender, setSender] = useState({ name: "", email: "" });
  const [copied, setCopied] = useState(false);
  const [chosen, setChosen] = useState<string>(FIRST);
  const thanks = useRef<HTMLHeadingElement>(null);
  const vehicle = useRef<HTMLImageElement>(null);
  const traffic = useRef<ReturnType<typeof drive>>(null);

  useEffect(() => {
    const img = vehicle.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = (id: string) => {
      const following = order[(order.indexOf(id) + 1) % order.length];
      setChosen(following);
      return following;
    };
    const run = drive(img, { first: FIRST, next, flies, wait: Infinity });
    traffic.current = run;
    const rest = whileSeen(img.parentElement!, run.step);
    return () => {
      rest();
      run.stop();
      traffic.current = null;
    };
  }, []);

  async function copy() {
    await navigator.clipboard.writeText(aboutMe.discord);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  function choose(id: string) {
    setChosen(id);
    if (traffic.current) return traffic.current.to(id);
    vehicle.current!.src = art(id);
    vehicle.current!.dataset.kind = flies(id) ? "plane" : "train";
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { name, email, message, _gotcha } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setStatus("sending");
    try {
      const response = await fetch(`${service}/api/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, _gotcha }),
      });
      if (!response.ok) throw new Error(`form: ${response.status}`);
      setSender({ name: name.trim(), email: email.trim() });
      setStatus("sent");
      traffic.current?.depart();
    } catch {
      setStatus("failed");
    }
  }

  useEffect(() => {
    if (status === "sent") thanks.current?.focus({ preventScroll: true });
  }, [status]);

  function again() {
    setStatus("idle");
    traffic.current?.to(chosen);
  }

  return (
    <>
      <div className={`page ${styles.top}`}>
        <div className={styles.title}>
          <h2>Write to me, by train or plane</h2>
          <p>About a job, a project, a paper, trains, or Cities: Skylines.</p>
          <p>
            <a href={`mailto:${aboutMe.email}`}>{aboutMe.email}</a>
            <a href={linkedin}>LinkedIn</a>
            <a href={aboutMe.steam}>Steam</a>
            <button type="button" onClick={copy} aria-label={`Copy my Discord name, ${aboutMe.discord}`} data-copied={copied || undefined}>
              <span>Discord {aboutMe.discord}</span>
              <span role="status">{copied && "Copied"}</span>
            </button>
          </p>
        </div>
        {status === "sent" ? (
          <div className={styles.thanks}>
            <h3 ref={thanks} tabIndex={-1}>
              Thanks, {sender.name}
            </h3>
            <p>
              Your message left with {nameOf(chosen)}. Any reply will go to {sender.email}.
            </p>
            <button type="button" onClick={again}>
              Write another
            </button>
          </div>
        ) : (
          <form onSubmit={send} className={styles.form}>
            <label htmlFor="name" className={styles.name}>
              Name
              <input id="name" name="name" autoComplete="name" required maxLength={100} disabled={status === "sending"} />
            </label>
            <label htmlFor="email" className={styles.email}>
              Your email
              <input id="email" name="email" type="email" autoComplete="email" required maxLength={200} disabled={status === "sending"} />
            </label>
            <label htmlFor="message" className={styles.message}>
              Message
              <textarea id="message" name="message" rows={4} required maxLength={5000} disabled={status === "sending"} />
            </label>
            {/* Hidden from people. Bots fill it in, and the service then drops the message. */}
            <input name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <fieldset className={styles.fleet}>
              <legend className="sr-only">Send it with</legend>
              {fleet.map(({ place, ids }) => (
                <div key={place} role="group" aria-label={place}>
                  <h3>{place}</h3>
                  {ids.map((id) => (
                    <label key={id} data-kind={flies(id) ? "plane" : "train"}>
                      <input type="radio" name="vehicle" value={id} checked={chosen === id} onChange={() => choose(id)} />
                      <span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={art(id)} alt="" loading="lazy" draggable={false} />
                      </span>
                      {nameOf(id)}
                    </label>
                  ))}
                </div>
              ))}
            </fieldset>
            <div className={styles.send}>
              <button disabled={status === "sending"}>{status === "sending" ? "Sending…" : `Send with ${nameOf(chosen)}`}</button>
              <p role="status">{status === "failed" && "Your message wasn't sent. Try again, or email me directly."}</p>
            </div>
          </form>
        )}
      </div>
      <div className={styles.line} aria-hidden="true">
        <Cities />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={vehicle} src={art(FIRST)} data-kind="train" alt="" draggable={false} />
      </div>
    </>
  );
}

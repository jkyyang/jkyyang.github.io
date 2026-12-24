"use client";

import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import type { Entry } from "@/data/experience";
import { still } from "@/lib/motion";
import { runAcross, runDown } from "./timeline-motion";
import { AHEAD, CARS, filled, FIRST_YEAR, HEIGHT, type Line, NEXT, parked, plan, type Plan, stand, STUDY, THROUGH, toUnits, WIDTH, WORK, YARD, YEARS } from "./timeline-plan";
import styles from "./timeline.module.css";

export function Timeline(props: { experience: Entry[]; education: Entry[]; today: string }) {
  const { experience, education, today } = props;
  const root = useRef<HTMLDivElement>(null);
  const drawing = plan(experience, education);
  const { runs, tracks } = drawing;
  const nose = parked(drawing, today);
  const reached = { work: tracks.work.at(nose.work)[0], study: tracks.study.at(nose.study)[0] };

  useEffect(() => {
    if (!root.current || still()) return;
    const board = root.current;
    const wide = matchMedia("(min-width: 1100px)");
    let stop = () => {};
    const begin = () => {
      stop();
      stop = wide.matches ? runAcross(board, plan(experience, education)) : runDown(board);
    };
    begin();
    wide.addEventListener("change", begin);
    return () => {
      stop();
      wide.removeEventListener("change", begin);
    };
  }, [experience, education]);

  return (
    <div id="experience" data-screen ref={root} className={styles.board}>
      <div className={styles.plan}>
        <section className={`${styles.above} ${styles.study}`}>
          <h2>Education</h2>
          <Entries entries={education} runs={runs.filter((run) => run.line === "study")} />
        </section>

        <div className={styles.tracks} aria-hidden="true">
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
            {Array.from({ length: YEARS }, (_, i) => {
              const x = i * 100;
              // A post can stand on a year.
              const post = runs.find((run) => run.from === x && !run.again);
              return (
                <g key={i}>
                  <path className={styles.tick} d={`M${x} ${post?.line === "study" ? STUDY : 0}V${post?.line === "work" ? post.y : HEIGHT}`} />
                  <text x={x + 6} y={12}>
                    {FIRST_YEAR + i}
                  </text>
                </g>
              );
            })}
            <g className={styles.ahead}>
              {Array.from({ length: AHEAD }, (_, i) => (
                <g key={i}>
                  <path className={styles.tick} d={`M${WIDTH + i * 100} 0V${HEIGHT}`} />
                  <text x={WIDTH + i * 100 + 6} y={12}>
                    {FIRST_YEAR + YEARS + i}
                  </text>
                </g>
              ))}
            </g>
            <path className={`${styles.track} ${styles.work}`} d={drawing.ahead} />
            <path className={`${styles.track} ${styles.work}`} d={drawing.branch} />
            <path className={`${styles.track} ${styles.work}`} d={`M${drawing.workStart} ${WORK}H${drawing.workEnd}`} />
            <path className={`${styles.track} ${styles.study}`} d={drawing.approach} />
          </svg>
          {runs.map((run) => (
            <div
              key={run.from}
              className={`${styles.run} ${styles[run.line]}`}
              style={{ "--x": run.from, "--y": run.y, "--length": run.to - run.from } as CSSProperties}
            >
              <i
                data-run={run.line}
                data-from={run.from}
                data-to={run.to}
                style={{ transform: `scaleX(${filled(reached[run.line], run.from, run.to)})` }}
              />
              <b className={styles.stop} data-at={run.from} data-line={run.line} />
              <b className={styles.end} />
            </div>
          ))}
          <div
            className={`${styles.run} ${styles.work} ${styles.planned}`}
            style={{ "--x": toUnits(NEXT.from), "--y": WORK, "--length": WIDTH + AHEAD * 100 - toUnits(NEXT.from) } as CSSProperties}
          >
            <i data-run="work" data-from={toUnits(NEXT.from)} data-to={WIDTH + AHEAD * 100} style={{ transform: "scaleX(0)" }} />
            <b className={styles.end} />
          </div>
          <div className={`${styles.run} ${styles.planned}`} style={{ "--x": NEXT.at, "--y": WORK, "--length": 0 } as CSSProperties}>
            <b className={styles.stop} data-at={NEXT.at} data-line="work" data-next data-closed="" />
          </div>
          {(["work", "study"] as const).map((line) =>
            Array.from({ length: CARS }, (_, i) => (
              <Car key={line + i} line={line} index={i} transform={stand(tracks[line], nose[line], i)} />
            )),
          )}
        </div>

        <div className={styles.yard} aria-hidden="true">
          {YARD.map((y, i) => i !== THROUGH && <i key={y} style={{ "--y": `${y}px` } as CSSProperties} />)}
          <i className={styles.through} style={{ "--y": `${YARD[THROUGH]}px` } as CSSProperties} />
          {[
            { line: "work", y: YARD[1], from: "48%" },
            { line: "study", y: YARD[4], from: "20%" },
          ].map(({ line, y, from }) => (
            <span key={y} className={styles.standing} style={{ left: from, top: y }}>
              {Array.from({ length: CARS }, (_, car) => (
                <Car key={car} line={line as Line} index={car} transform={`translateX(${44 * (CARS - 1 - car)}px)`} />
              ))}
            </span>
          ))}
        </div>

        <section className={`${styles.below} ${styles.work}`}>
          <h2>Experience</h2>
          <Entries entries={experience} runs={runs.filter((run) => run.line === "work")} next />
        </section>
      </div>
    </div>
  );
}

function Entries({ entries, runs, next: planned }: { entries: Entry[]; runs: Plan["runs"]; next?: boolean }) {
  const firsts = runs.filter((run) => !run.again);
  // Oldest first, so the train on a phone runs forward in time.
  const inOrder = [...entries].sort((a, b) => a.runs[0].start.localeCompare(b.runs[0].start));
  return (
    <ol>
      {inOrder.map((entry, i) => {
        const { from, y, line } = firsts.find((run) => run.entry === entry)!;
        const next = Math.min(WIDTH, ...firsts.map((run) => run.from).filter((x) => x > from));
        // No room before the next one starts, so the text hangs on the other side of its post.
        const back = next - from < 100;
        const width = back ? 242 : Math.min(next - from, 340);
        return (
          <li
            key={entry.title}
            data-at={from}
            data-line={line}
            className={`${styles.entry} ${back ? styles.back : ""}`}
            style={{ "--at": back ? from - width : from, "--width": width, "--y": y } as CSSProperties}
          >
            <span className={styles.post} aria-hidden="true" />
            <span className={styles.rail} aria-hidden="true">
              {entry.runs.map((run) => (
                <i key={run.start}>
                  <i data-bar />
                </i>
              ))}
            </span>
            {line === "study" && i === 0 && (
              <span className={styles.down} aria-hidden="true">
                {Array.from({ length: CARS }, (_, car) => (
                  <Car key={car} line="study" index={car} transform={`translateY(${-44 * car - 34}px) rotate(90deg)`} />
                ))}
              </span>
            )}
            <div className={styles.about}>
              {/* The place name is in the text, so the crest and the stamp are decoration. */}
              <div className={styles.marks}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/crests/${entry.crest}`} alt="" className={entry.wideCrest ? styles.wideCrest : ""} data-dark={entry.crest === "procor.svg" || undefined} data-seal={entry.crest === "sichuan.webp" || undefined} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/art/marks/${entry.crest.split(".")[0]}.svg`} alt="" className={styles.mark} data-deep />
              </div>
              <h3>{entry.title}</h3>
              {entry.team && (
                <p className={styles.place}>{entry.team.url ? <a href={entry.team.url}>{entry.team.name}</a> : entry.team.name}</p>
              )}
              <p className={styles.place}>{entry.url ? <a href={entry.url}>{entry.place}</a> : entry.place}</p>
              {entry.city && <p>{entry.city}</p>}
              {/* A line breaks between two stays, never inside one. */}
              <p>
                {entry.dates.split(", ").map((stay, n) => (
                  <Fragment key={stay}>
                    {n > 0 && ", "}
                    <span className="whitespace-nowrap">{stay}</span>
                  </Fragment>
                ))}
              </p>
              {entry.advisor && (
                <p>
                  Advisor: <a href={entry.advisor.url}>{entry.advisor.name}</a>
                </p>
              )}
              {entry.manager && (
                <p>
                  Manager:{" "}
                  <a href={entry.manager.url}>{entry.manager.name}</a>
                </p>
              )}
            </div>
            <div className={styles.keywords}>
              {entry.keywords.map((group) => (
                <div key={group.label}>
                  <h4>{group.label}</h4>
                  <ul>
                    {group.words.map((word) => (
                      <li key={word}>{word}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </li>
        );
      })}
      {planned && (
        <li
          data-at={NEXT.at}
          data-line="work"
          data-next
          className={`${styles.entry} ${styles.next}`}
          style={{ "--at": NEXT.at, "--width": NEXT.width, "--y": WORK } as CSSProperties}
        >
          <span className={styles.post} aria-hidden="true" />
          <span className={styles.rail} aria-hidden="true">
            <i>
              <i data-bar />
            </i>
          </span>
          <div className={styles.about}>
            <h3>Next stop: your team?</h3>
            <p className={styles.place}>Seeking a new grad role, from April 2027</p>
            <p>
              <a href="#contact">Write to me</a>
            </p>
          </div>
        </li>
      )}
    </ol>
  );
}

/** A car from above, heading right. Each train has a cab at both ends. */
function Car({ line, index, transform }: { line: Line; index: number; transform: string }) {
  const cab = index === 0 || index === CARS - 1;
  return (
    <span className={`${styles.car} ${styles[line]}`} data-car={line} style={{ transform }}>
      <svg viewBox="0 0 26 12" style={index ? { transform: "scaleX(-1)" } : undefined}>
        <path d={cab ? "M1 .8H16.5C22.5.8 25.3 3 25.3 6S22.5 11.2 16.5 11.2H1Z" : "M1 .8H25V11.2H1Z"} />
        <path className={styles.roof} d={cab ? "M3 3.2H15V8.8H3Z" : "M3 3.2H23V8.8H3Z"} />
        {cab ? (
          <path className={styles.glass} d="M18.2 2.7C21.6 3 23 4.3 23 6S21.6 9 18.2 9.3C19.3 7.2 19.3 4.8 18.2 2.7Z" />
        ) : (
          <path className={styles.vent} d="M6 4.6H11V7.4H6ZM15 4.6H20V7.4H15Z" />
        )}
      </svg>
    </span>
  );
}

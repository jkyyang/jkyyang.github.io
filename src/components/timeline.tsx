import type { Entry } from "@/data/experience";

export function Timeline(props: { title: string; entries: Entry[]; columns: string }) {
  const { title, entries, columns } = props;
  return (
    <section>
      <h2 className="text-[clamp(1.875rem,3vw,3.25rem)] font-semibold leading-tight">{title}</h2>
      <ol className={`mt-6 grid gap-x-8 gap-y-4 ${columns}`}>
        {entries.map((entry) => (
          <li key={entry.title} className="border-t-2 border-ink py-5">
            <div className="flex items-start justify-between gap-5 md:flex-col-reverse md:justify-end">
              <div className="min-w-0">
                <h3 className="text-xl font-semibold leading-snug">{entry.title}</h3>
                <p className="mt-1 text-lg leading-snug">
                  {entry.url ? (
                    <a className="link" href={entry.url}>
                      {entry.place}
                    </a>
                  ) : (
                    entry.place
                  )}
                </p>
                <p className="mt-1 text-muted">{entry.dates}</p>
                {entry.advisor && <p className="text-muted">Advisor: {entry.advisor}</p>}
              </div>
              {/* The place name is already in the text, so the crest is decoration. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/crests/${entry.crest}`}
                alt=""
                className={`flex-none object-contain md:object-left ${
                  entry.wideCrest ? "mt-1 w-24 md:mt-0 md:h-16 md:w-40" : "h-16 w-16"
                }`}
              />
            </div>
            {entry.keywords.map((group) => (
              <div key={group.label} className="mt-4">
                <h4 className="text-[15px] text-muted">{group.label}</h4>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {group.words.map((word) => (
                    <li
                      key={word}
                      className={`px-2.5 py-1 text-base font-medium leading-snug ${
                        group.label === "Tasks" ? "bg-[#e6ecf7]" : "bg-livery"
                      }`}
                    >
                      {word}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </li>
        ))}
      </ol>
    </section>
  );
}

import type { Entry } from "@/data/experience";

export function Timeline({ title, entries }: { title: string; entries: Entry[] }) {
  return (
    <section>
      <h2 className="text-3xl font-semibold">{title}</h2>
      <ol className="mt-6">
        {entries.map((entry) => (
          <li key={entry.title} className="flex items-start justify-between gap-5 border-t border-rule py-5">
            <div className="min-w-0">
              <h3 className="text-xl font-semibold">{entry.title}</h3>
              <p className="text-lg">
                {entry.url ? (
                  <a className="link" href={entry.url}>
                    {entry.place}
                  </a>
                ) : (
                  entry.place
                )}
              </p>
              <p className="text-muted">{entry.dates}</p>
              {entry.detail && <p className="mt-2 max-w-[60ch]">{entry.detail}</p>}
            </div>
            {entry.crest && (
              // The place name is already in the text, so the crest is decoration.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/crests/${entry.crest}`}
                alt=""
                className={`flex-none object-contain ${entry.wideCrest ? "mt-1 w-24 sm:w-36" : "h-16 w-16"}`}
              />
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

import type { Entry } from "@/data/experience";

export function Timeline({ title, entries }: { title: string; entries: Entry[] }) {
  return (
    <section>
      <h2 className="text-3xl font-semibold">{title}</h2>
      <ol className="mt-6">
        {entries.map((entry) => (
          <li key={entry.title} className="border-t border-rule py-5">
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
          </li>
        ))}
      </ol>
    </section>
  );
}

import { useState } from 'react';

const INITIAL_YEARS_VISIBLE = 12;

function YearRow({ entry }) {
  const [expanded, setExpanded] = useState(false);
  const events = Array.isArray(entry.events) ? entry.events.filter(Boolean) : [];
  const fyLabel = entry.financialYear || String(entry.year);

  return (
    <li id={`year-${entry.year}`} className="py-5">
      <div className="max-w-[70ch]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-base font-bold text-[#1B2838] tabular-nums">
              {fyLabel}
            </h3>
            {entry.unreliable && (
              <span className="border border-[#8A4B08]/35 bg-[#8A4B08]/10 px-2 py-0.5 text-xs font-semibold text-[#8A4B08]">
                Unreliable
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-[#5B2A66] underline underline-offset-4 hover:text-[#441E4D]"
          >
            {expanded
              ? 'Hide source filings'
              : `Show source filings (${events.length})`}
          </button>
        </div>

        {events.length === 0 ? (
          <p className="mt-2 text-sm text-[#1B2838]/75">
            No filings were recorded in this financial year.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-[#1B2838]/90">
            {events.map((ev, idx) => (
              <li key={idx}>• {ev}</li>
            ))}
          </ul>
        )}

        {expanded && (
          <div className="mt-4 border-l-2 border-[#5B2A66] pl-4 text-xs leading-relaxed text-[#1B2838]/80">
            {entry.source ? (
              <p>
                <span className="font-semibold text-[#1B2838]">
                  Primary accounts filing:{' '}
                </span>
                {entry.source.label}
                {entry.source.id && (
                  <span className="ml-1.5 text-[#1B2838]/60 tabular-nums">
                    (Form ref: {entry.source.id})
                  </span>
                )}
              </p>
            ) : (
              <p>No Accounts form was filed for {fyLabel}.</p>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export default function Timeline({ years = [] }) {
  const [showAll, setShowAll] = useState(false);

  // Newest first
  const sortedNewestFirst = [...(Array.isArray(years) ? years : [])]
    .filter((item) => item && item.year !== null && item.year !== undefined)
    .sort((a, b) => Number(b.year) - Number(a.year));

  const hasMore = sortedNewestFirst.length > INITIAL_YEARS_VISIBLE;
  const visible =
    showAll || !hasMore
      ? sortedNewestFirst
      : sortedNewestFirst.slice(0, INITIAL_YEARS_VISIBLE);

  return (
    <section aria-labelledby="timeline-heading" className="border-t border-slate-200 pt-10">
      <div className="max-w-[70ch]">
        <h2
          id="timeline-heading"
          className="text-xl font-bold tracking-tight text-[#1B2838] sm:text-2xl"
        >
          Year-by-year timeline
        </h2>
        <p className="mt-1 text-sm text-[#1B2838]/75">
          Newest financial year first. Expand any year to inspect its source
          filing details.
        </p>
      </div>

      {sortedNewestFirst.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2838]/75">
          No timeline events are available.
        </p>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
            {visible.map((entry) => (
              <YearRow key={entry.year} entry={entry} />
            ))}
          </ul>

          {hasMore && (
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center rounded-md border border-[#5B2A66] px-4 py-2 text-sm font-semibold text-[#5B2A66] hover:bg-[#5B2A66]/5"
              >
                {showAll
                  ? 'Show fewer years'
                  : `Show all ${sortedNewestFirst.length} years`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

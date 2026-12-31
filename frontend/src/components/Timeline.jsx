import { useState } from 'react';

const INITIAL_YEARS_VISIBLE = 12;

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'directors', label: 'Directors' },
  { id: 'loans', label: 'Loans & Shares' },
  { id: 'problems', label: 'Unreliable / Missing' },
];

function matchesFilter(entry, filterId) {
  if (filterId === 'all') return true;
  const events = Array.isArray(entry.events) ? entry.events.join(' ') : '';
  if (filterId === 'accounts') return /accounts/i.test(events);
  if (filterId === 'directors') return /director|board|started/i.test(events);
  if (filterId === 'loans') return /loan|share/i.test(events);
  if (filterId === 'problems') return Boolean(entry.unreliable) || entry.revenue === null;
  return true;
}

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
            className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-[#5B2A66] underline underline-offset-4 hover:text-[#441E4D] print:hidden"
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

        <div
          aria-hidden={!expanded}
          className={`grid transition-all duration-200 motion-reduce:transition-none print:grid-rows-[1fr] ${
            expanded ? 'mt-4 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 print:mt-4 print:opacity-100'
          }`}
        >
          <div className="overflow-hidden border-l-2 border-[#5B2A66] pl-4 text-xs leading-relaxed text-[#1B2838]/80">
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
        </div>
      </div>
    </li>
  );
}

export default function Timeline({ years = [] }) {
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  const sortedNewestFirst = [...(Array.isArray(years) ? years : [])]
    .filter((item) => item && item.year !== null && item.year !== undefined)
    .sort((a, b) => Number(b.year) - Number(a.year));

  const trimmedQuery = query.trim().toLowerCase();
  const filtered = sortedNewestFirst.filter((entry) => {
    if (!matchesFilter(entry, filter)) return false;
    if (!trimmedQuery) return true;
    const haystack = [
      entry.financialYear,
      String(entry.year),
      entry.source?.label || '',
      ...(entry.events || []),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(trimmedQuery);
  });

  const hasMore = filtered.length > INITIAL_YEARS_VISIBLE;
  const visible =
    showAll || !hasMore ? filtered : filtered.slice(0, INITIAL_YEARS_VISIBLE);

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
          Newest financial year first. Search or filter events, and expand any
          year to inspect its source filing details.
        </p>

        {/* Search & filter controls */}
        <div className="mt-4 space-y-3 print:hidden">
          <label htmlFor="timeline-search" className="sr-only">
            Search timeline
          </label>
          <input
            id="timeline-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events, directors, loans, or year (e.g. 2021)..."
            className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 text-sm text-[#1B2838] placeholder:text-slate-400"
          />

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter timeline">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[44px] items-center rounded-md border px-3 text-xs font-semibold ${
                    active
                      ? 'border-[#5B2A66] bg-[#5B2A66] text-white'
                      : 'border-slate-300 bg-white text-[#1B2838] hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 max-w-[70ch] border-y border-slate-200 py-6">
          <p className="text-sm font-medium text-[#1B2838]">
            No timeline entries match your search or filter.
          </p>
          {(trimmedQuery || filter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="mt-3 inline-flex min-h-[44px] items-center rounded-md border border-[#5B2A66] px-4 text-sm font-semibold text-[#5B2A66] hover:bg-[#5B2A66]/5"
            >
              Clear search and filters
            </button>
          )}
        </div>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
            {visible.map((entry) => (
              <YearRow key={entry.year} entry={entry} />
            ))}
          </ul>

          {hasMore && (
            <div className="mt-5 print:hidden">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center rounded-md border border-[#5B2A66] px-4 py-2 text-sm font-semibold text-[#5B2A66] hover:bg-[#5B2A66]/5"
              >
                {showAll
                  ? 'Show fewer years'
                  : `Show all ${filtered.length} years`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

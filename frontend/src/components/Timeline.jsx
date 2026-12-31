import { useState } from 'react';

const INITIAL_YEARS_VISIBLE = 4;
const INITIAL_EVENTS_VISIBLE = 3;

function YearEvents({ events = [] }) {
  const [expanded, setExpanded] = useState(false);
  const list = Array.isArray(events) ? events.filter(Boolean) : [];

  if (list.length === 0) {
    return (
      <p className="mt-2 text-sm text-slate-500">
        No major events recorded for this year.
      </p>
    );
  }

  const isCollapsible = list.length > INITIAL_EVENTS_VISIBLE;
  const visibleEvents =
    expanded || !isCollapsible ? list : list.slice(0, INITIAL_EVENTS_VISIBLE);
  const hiddenCount = list.length - INITIAL_EVENTS_VISIBLE;

  return (
    <div className="mt-2.5">
      <ul className="space-y-2">
        {visibleEvents.map((event, idx) => (
          <li
            key={`${idx}-${String(event).slice(0, 24)}`}
            className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
          >
            <span
              aria-hidden="true"
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400"
            />
            <span>{event}</span>
          </li>
        ))}
      </ul>

      {isCollapsible && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-3 text-xs font-semibold text-indigo-600 hover:text-indigo-700 focus:outline-none focus-visible:underline"
        >
          {expanded ? 'Show less' : `Show more (${hiddenCount} more)`}
        </button>
      )}
    </div>
  );
}

export default function Timeline({ years = [] }) {
  const [showAllYears, setShowAllYears] = useState(false);

  const sortedYears = [...(Array.isArray(years) ? years : [])]
    .filter((item) => item && item.year !== null && item.year !== undefined)
    .sort((a, b) => Number(a.year) - Number(b.year));

  const hasMoreYears = sortedYears.length > INITIAL_YEARS_VISIBLE;
  const visibleYears =
    showAllYears || !hasMoreYears
      ? sortedYears
      : sortedYears.slice(0, INITIAL_YEARS_VISIBLE);
  const hiddenYearsCount = sortedYears.length - INITIAL_YEARS_VISIBLE;

  return (
    <section aria-labelledby="timeline-heading" className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="timeline-heading"
          className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl"
        >
          Year-by-Year Timeline
        </h2>
        {sortedYears.length > 0 && (
          <span className="text-sm text-slate-500">
            {sortedYears.length} {sortedYears.length === 1 ? 'year' : 'years'}
          </span>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8">
        {sortedYears.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No timeline events available yet.
          </p>
        ) : (
          <div>
            <ol className="relative space-y-8 border-l border-slate-200 pl-6 sm:pl-8">
              {visibleYears.map((entry) => (
                <li key={entry.year} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[29px] top-1 flex h-3 w-3 items-center justify-center rounded-full bg-indigo-600 ring-4 ring-white sm:-left-[37px]"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-0.5 text-sm font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/15">
                      {entry.year}
                    </span>
                  </div>

                  <YearEvents events={entry.events} />
                </li>
              ))}
            </ol>

            {hasMoreYears && (
              <div className="mt-8 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAllYears((prev) => !prev)}
                  className="inline-flex items-center rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-2 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-100/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  {showAllYears
                    ? 'Show less'
                    : `Show more (${hiddenYearsCount} more ${
                        hiddenYearsCount === 1 ? 'year' : 'years'
                      })`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

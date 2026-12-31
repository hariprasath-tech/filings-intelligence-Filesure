import { useState } from 'react';
import { t } from '../i18n';
import { formatStructuredEvent } from '../i18n/formatters';

const INITIAL_YEARS_VISIBLE = 12;

const FILTERS = [
  { id: 'all', key: 'timeline.filterAll' },
  { id: 'accounts', key: 'timeline.filterAccounts' },
  { id: 'directors', key: 'timeline.filterDirectors' },
  { id: 'loans', key: 'timeline.filterLoans' },
  { id: 'problems', key: 'timeline.filterProblems' },
];

function getFilingFy(f) {
  if (typeof f?.financial_year === 'string' && /^\d{4}/.test(f.financial_year)) {
    return f.financial_year;
  }
  const iso = /^(\d{4})-(\d{2})/.exec(f?.filed || '');
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const start = m >= 4 ? y : y - 1;
    return `${start}-${String(start + 1).slice(-2)}`;
  }
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(f?.filed || '');
  if (dmy) {
    const y = Number(dmy[3]);
    const m = Number(dmy[2]);
    const start = m >= 4 ? y : y - 1;
    return `${start}-${String(start + 1).slice(-2)}`;
  }
  return '';
}

function getLocalizedEventsForYear(entry, rawFilings = [], lang = 'en') {
  if (lang === 'en' || !Array.isArray(rawFilings) || rawFilings.length === 0) {
    return Array.isArray(entry.events) ? entry.events.filter(Boolean) : [];
  }
  const fyLabel = entry.financialYear || String(entry.year);
  const seenIds = new Set();
  const matched = rawFilings.filter((f) => {
    if (getFilingFy(f) !== fyLabel) return false;
    if (f?.id && seenIds.has(f.id)) return false;
    if (f?.id) seenIds.add(f.id);
    return true;
  });
  if (matched.length === 0) {
    return Array.isArray(entry.events) ? entry.events.filter(Boolean) : [];
  }
  return matched.map((f) => formatStructuredEvent(f, lang)).filter(Boolean);
}

function matchesFilter(entry, filterId) {
  if (filterId === 'all') return true;
  const events = Array.isArray(entry.events) ? entry.events.join(' ') : '';
  if (filterId === 'accounts') return /accounts/i.test(events);
  if (filterId === 'directors') return /director|board|started/i.test(events);
  if (filterId === 'loans') return /loan|share/i.test(events);
  if (filterId === 'problems') return Boolean(entry.unreliable) || entry.revenue === null;
  return true;
}

function YearRow({ entry, rawFilings = [], lang = 'en' }) {
  const [expanded, setExpanded] = useState(false);
  const events = getLocalizedEventsForYear(entry, rawFilings, lang);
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
                {t(lang, 'chart.unreliable')}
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
              ? t(lang, 'timeline.hideSources')
              : t(lang, 'timeline.showSources', { count: events.length })}
          </button>
        </div>

        {events.length === 0 ? (
          <p className="mt-2 text-sm text-[#1B2838]/75">
            {t(lang, 'timeline.noEvents')}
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
                  {t(lang, 'timeline.primarySource')}{' '}
                </span>
                {entry.source.label}
                {entry.source.id && (
                  <span className="ml-1.5 text-[#1B2838]/60 tabular-nums">
                    (Form ref: {entry.source.id})
                  </span>
                )}
              </p>
            ) : (
              <p>{t(lang, 'timeline.noAccountsFy', { fy: fyLabel })}</p>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

export default function Timeline({ years = [], rawFilings = [], lang = 'en' }) {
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
          {t(lang, 'timeline.heading')}
        </h2>
        <p className="mt-1 text-sm text-[#1B2838]/75">
          {t(lang, 'timeline.subtitle')}
        </p>

        {/* Search & filter controls */}
        <div className="mt-4 space-y-3 print:hidden">
          <label htmlFor="timeline-search" className="sr-only">
            {t(lang, 'timeline.searchPlaceholder')}
          </label>
          <input
            id="timeline-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(lang, 'timeline.searchPlaceholder')}
            className="min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3.5 text-sm text-[#1B2838] placeholder:text-slate-400"
          />

          <div className="flex flex-wrap gap-2" role="group" aria-label={t(lang, 'timeline.heading')}>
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
                  {t(lang, f.key)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 max-w-[70ch] border-y border-slate-200 py-6">
          <p className="text-sm font-medium text-[#1B2838]">
            {t(lang, 'timeline.noResults')}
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
              {t(lang, 'timeline.clearFilters')}
            </button>
          )}
        </div>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
            {visible.map((entry) => (
              <YearRow key={entry.year} entry={entry} rawFilings={rawFilings} lang={lang} />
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
                  ? t(lang, 'timeline.showFewerYears')
                  : t(lang, 'timeline.showAllYears', { count: filtered.length })}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

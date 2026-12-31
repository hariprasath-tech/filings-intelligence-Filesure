import { useState } from 'react';
import { t } from '../i18n';

const TABS = [
  { id: 'overview', key: 'explore.tabOverview' },
  { id: 'financials', key: 'explore.tabFinancials' },
  { id: 'directors', key: 'explore.tabDirectors' },
  { id: 'loans', key: 'explore.tabLoans' },
  { id: 'filings', key: 'explore.tabFilings' },
];

function AnnotateDot({ number, label, explanation, activeDot, onActivate }) {
  const isOpen = activeDot === number;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 align-middle">
      <button
        type="button"
        onClick={() => onActivate(isOpen ? null : number)}
        onMouseEnter={() => onActivate(number)}
        onFocus={() => onActivate(number)}
        aria-expanded={isOpen}
        aria-label={`Note ${number}: ${label}`}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#8A4B08] text-[11px] font-bold text-white hover:bg-[#6E3B06]"
      >
        {number}
      </button>
      {isOpen && (
        <span
          role="note"
          className="rounded border border-[#8A4B08]/35 bg-[#8A4B08]/10 px-2 py-0.5 text-xs font-medium text-[#8A4B08]"
        >
          {explanation}
        </span>
      )}
    </span>
  );
}

export default function ExplorePanel({ story, lang = 'en' }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [activeDot, setActiveDot] = useState(null);

  if (!story) return null;

  const years = Array.isArray(story.years) ? story.years : [];
  const issues = Array.isArray(story.issues) ? story.issues : [];
  const rawFilings = Array.isArray(story.rawFilings) ? story.rawFilings : [];

  const reliableYears = years.filter((y) => !y.unreliable && y.revenue !== null);
  const latestReliable = reliableYears[reliableYears.length - 1] ?? null;

  const y2023 = years.find((y) => Number(y.year) === 2023);
  const y2020 = years.find((y) => Number(y.year) === 2020);
  const y2021 = years.find((y) => Number(y.year) === 2021);

  const directorEvents = years.flatMap((y) =>
    (y.events || [])
      .filter((ev) => /director|board|started/i.test(ev))
      .map((ev) => ({ fy: y.financialYear || String(y.year), text: ev }))
  );

  const loanEvents = years.flatMap((y) =>
    (y.events || [])
      .filter((ev) => /loan|share/i.test(ev))
      .map((ev) => ({ fy: y.financialYear || String(y.year), text: ev }))
  );

  const handleTabKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = TABS[(idx + 1) % TABS.length];
      setActiveTab(next.id);
      setActiveDot(null);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = TABS[(idx - 1 + TABS.length) % TABS.length];
      setActiveTab(prev.id);
      setActiveDot(null);
    }
  };

  return (
    <section
      aria-labelledby="explore-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="explore-heading"
          className="text-lg font-bold tracking-tight text-[#1B2838] sm:text-xl"
        >
          {t(lang, 'explore.heading')}
        </h2>
        <span className="text-xs text-[#1B2838]/70">
          {t(lang, 'explore.hint')}
        </span>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Explore company sections"
        className="mt-4 flex gap-1.5 overflow-x-auto border-b border-slate-200 pb-2 print:hidden"
      >
        {TABS.map((tab, idx) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`explore-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`explore-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => {
                setActiveTab(tab.id);
                setActiveDot(null);
              }}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`inline-flex min-h-[44px] shrink-0 items-center rounded-lg px-3.5 text-xs font-semibold ${
                selected
                  ? 'bg-[#5B2A66] text-white'
                  : 'bg-slate-50 text-[#1B2838] hover:bg-slate-100'
              }`}
            >
              {t(lang, tab.key)}
            </button>
          );
        })}
      </div>

      {/* Panel content */}
      <div
        id={`explore-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`explore-tab-${activeTab}`}
        className="mt-4 text-sm text-[#1B2838]/90"
      >
        {activeTab === 'overview' && (
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#1B2838]/65">
                Company
              </dt>
              <dd className="mt-1 font-semibold text-[#1B2838]">
                {story.company?.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#1B2838]/65">
                CIN / Status
              </dt>
              <dd className="mt-1 tabular-nums">
                {story.company?.cin || 'Not available'} ·{' '}
                {story.company?.status || 'Not available'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#1B2838]/65">
                Latest reliable accounts
              </dt>
              <dd className="mt-1 font-semibold tabular-nums">
                {latestReliable
                  ? `${latestReliable.financialYear}: ₹${latestReliable.revenue} lakh rev, ₹${latestReliable.profit} lakh profit`
                  : 'Not available'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#1B2838]/65">
                Problems flagged
              </dt>
              <dd className="mt-1 font-semibold text-[#8A4B08] tabular-nums">
                {issues.length} {issues.length === 1 ? 'problem' : 'problems'}
              </dd>
            </div>
          </dl>
        )}

        {activeTab === 'financials' && (
          <ul className="space-y-3 tabular-nums">
            {latestReliable && (
              <li>
                <span className="font-semibold">{latestReliable.financialYear}:</span>{' '}
                Revenue {latestReliable.revenue} {latestReliable.unit}, Profit{' '}
                {latestReliable.profit} {latestReliable.unit}
              </li>
            )}
            {y2023 && (
              <li className="flex flex-wrap items-center gap-2">
                <span>
                  <span className="font-semibold">{y2023.financialYear}:</span>{' '}
                  Revenue {y2023.revenue} {y2023.unit}, Profit {y2023.profit}{' '}
                  {y2023.unit}
                </span>
                <AnnotateDot
                  number={1}
                  label="2023-24 unreliable"
                  explanation="Unreliable: 8.91 lakhs vs 638 lakhs in 2022-23; excluded from growth comparisons."
                  activeDot={activeDot}
                  onActivate={setActiveDot}
                />
              </li>
            )}
            {y2021 && (
              <li>
                <span className="font-semibold">{y2021.financialYear}:</span>{' '}
                Revenue {y2021.revenue} {y2021.unit}, Profit {y2021.profit}{' '}
                {y2021.unit} (revised filing used)
              </li>
            )}
            {y2020 && (
              <li className="flex flex-wrap items-center gap-2">
                <span>
                  <span className="font-semibold">{y2020.financialYear}:</span>{' '}
                  Accounts Not available
                </span>
                <AnnotateDot
                  number={2}
                  label="2020-21 missing"
                  explanation="No Accounts filing for 2020-21; shown as a gap, never 0."
                  activeDot={activeDot}
                  onActivate={setActiveDot}
                />
              </li>
            )}
          </ul>
        )}

        {activeTab === 'directors' && (
          <ul className="space-y-2">
            {directorEvents.length === 0 ? (
              <li>No director events recorded.</li>
            ) : (
              directorEvents.map((ev, i) => (
                <li key={i}>
                  <span className="font-semibold text-[#5B2A66] tabular-nums">
                    {ev.fy}:{' '}
                  </span>
                  {ev.text}
                </li>
              ))
            )}
          </ul>
        )}

        {activeTab === 'loans' && (
          <ul className="space-y-2.5">
            {loanEvents.length === 0 ? (
              <li>No loan or share filings recorded.</li>
            ) : (
              loanEvents.map((ev, i) => {
                const isRepaid = /repayment/i.test(ev.text);
                return (
                  <li key={i} className="flex flex-wrap items-center gap-2">
                    <span>
                      <span className="font-semibold text-[#5B2A66] tabular-nums">
                        {ev.fy}:{' '}
                      </span>
                      {ev.text}
                    </span>
                    {isRepaid && (
                      <AnnotateDot
                        number={3}
                        label="Loan date order"
                        explanation="S1190 is dated 30 Jun 2019 before S1102 on 20 Jan 2020; ID suggests date may be wrong."
                        activeDot={activeDot}
                        onActivate={setActiveDot}
                      />
                    )}
                  </li>
                );
              })
            )}
          </ul>
        )}

        {activeTab === 'filings' && (
          <div className="space-y-2 tabular-nums">
            <p>
              <span className="font-semibold">Total raw records:</span>{' '}
              {rawFilings.length || years.length} filings across {years.length}{' '}
              financial years.
            </p>
            <p className="text-xs text-[#1B2838]/75">
              Duplicate ID S1081 (2018-19) is deduplicated in totals; all raw
              records remain unaltered in the database.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

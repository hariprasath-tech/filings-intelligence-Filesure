function findYearEntry(years, startYear) {
  return (Array.isArray(years) ? years : []).find(
    (y) => Number(y.year) === Number(startYear)
  );
}

export default function RawVsStory({ rawFilings = [], years = [], issues = [] }) {
  const filings = Array.isArray(rawFilings) ? rawFilings : [];

  if (filings.length === 0) {
    return null;
  }

  const s1081Records = filings.filter((f) => f?.id === 'S1081');
  const mixedUnitRecords = filings.filter(
    (f) => f?.form === 'Accounts' && f?.unit && f.unit.toLowerCase() !== 'lakhs'
  );
  const revised2021Records = filings.filter(
    (f) => f?.form === 'Accounts' && f?.financial_year === '2021-22'
  );
  const loanRecords = filings.filter(
    (f) => f?.form === 'Loan registered' || f?.form === 'Loan repaid'
  );
  const s1239Record = filings.find((f) => f?.id === 'S1239');

  const y2018 = findYearEntry(years, 2018);
  const y2016 = findYearEntry(years, 2016);
  const y2022 = findYearEntry(years, 2022);
  const y2021 = findYearEntry(years, 2021);
  const y2023 = findYearEntry(years, 2023);
  const loanIssue = (Array.isArray(issues) ? issues : []).find((i) =>
    /Loan repayment dated before/i.test(i?.title || '')
  );

  const comparisons = [
    s1081Records.length > 0 && {
      title: 'Duplicate ID S1081 & DD/MM/YYYY date (2018-19)',
      raw: s1081Records,
      storyText: y2018
        ? `Counted once for ${y2018.financialYear}: revenue ₹${y2018.revenue} lakh, profit ₹${y2018.profit} lakh (${y2018.source?.label || 'Accounts'}).`
        : 'Counted once for 2018-19.',
    },
    mixedUnitRecords.length > 0 && {
      title: 'Mixed monetary units (rupees, lakhs, crores)',
      raw: mixedUnitRecords,
      storyText: `Converted to ₹ lakh for consistent charts while keeping original units visible: 2016-17 = ${y2016?.revenue ?? 'Not available'} lakh (from ${y2016?.originalRevenue} ${y2016?.originalUnit}); 2022-23 = ${y2022?.revenue ?? 'Not available'} lakh (from ${y2022?.originalRevenue} ${y2022?.originalUnit}).`,
    },
    revised2021Records.length > 1 && {
      title: 'Revised 2021-22 accounts (S1166 vs S1171)',
      raw: revised2021Records,
      storyText: y2021
        ? `Used the later revised filing for ${y2021.financialYear}: revenue ₹${y2021.revenue} lakh, profit ₹${y2021.profit} lakh (${y2021.source?.label || ''}).`
        : 'Used the revised 2021-22 filing.',
    },
    loanRecords.length > 0 && {
      title: 'Loan repaid dated before loan registration',
      raw: loanRecords,
      storyText: loanIssue
        ? `${loanIssue.detail} ${loanIssue.handling}`
        : 'Both dates kept as filed and sorted chronologically in the timeline.',
    },
    s1239Record && {
      title: '2023-24 sudden drop ("8.91 lakhs")',
      raw: [s1239Record],
      storyText: y2023
        ? `Shown as reported (₹${y2023.revenue} lakh, profit ₹${y2023.profit} lakh), marked Unreliable, and excluded from growth comparisons.`
        : 'Marked Unreliable and excluded from comparisons.',
    },
  ].filter(Boolean);

  if (comparisons.length === 0) {
    return null;
  }

  return (
    <section
      id="raw-vs-story"
      aria-labelledby="raw-vs-story-heading"
      className="scroll-mt-6 border-t border-slate-200 pt-10"
    >
      <div className="max-w-[70ch]">
        <h2
          id="raw-vs-story-heading"
          className="text-xl font-bold tracking-tight text-[#1B2838] sm:text-2xl"
        >
          Raw filings vs the story
        </h2>
        <p className="mt-1 text-sm text-[#1B2838]/75">
          Exact records from the filings JSON beside how this page presents them
          without altering the underlying data.
        </p>
      </div>

      <div className="mt-6 space-y-5">
        {comparisons.map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <h3 className="text-sm font-bold text-[#1B2838]">{item.title}</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1B2838]/70">
                  Raw filing record(s)
                </p>
                <pre className="mt-1.5 max-h-48 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-[#1B2838] tabular-nums">
                  {JSON.stringify(item.raw, null, 2)}
                </pre>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5B2A66]">
                  What the page says
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#1B2838]/90">
                  {item.storyText}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

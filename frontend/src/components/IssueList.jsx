function inferWhyItMatters(title = '') {
  if (/Mixed monetary units/i.test(title)) {
    return 'Comparing rupees, lakhs, and crores directly would make earlier years look thousands of times larger or smaller than they are.';
  }
  if (/Unusual revenue/i.test(title)) {
    return 'A sudden drop or jump of this size usually points to a mislabelled unit and would distort growth rates.';
  }
  if (/Missing accounts/i.test(title)) {
    return 'Treating a missing year as zero would make it look like the business had no sales that year.';
  }
  if (/Revised accounts/i.test(title)) {
    return 'Using the superseded filing would show outdated revenue and profit figures.';
  }
  if (/Duplicate filing/i.test(title)) {
    return 'Counting the same filing twice would double that year’s numbers.';
  }
  if (/Non-standard date/i.test(title)) {
    return 'Inconsistent date formats can cause filings to sort in the wrong order.';
  }
  if (/Loan repayment dated before/i.test(title)) {
    return 'A repayment dated before the loan was registered indicates a clerical date error in the filing.';
  }
  return 'This inconsistency can affect how the company’s financial history is read.';
}

export default function IssueList({ issues = [], notes = [] }) {
  const list = Array.isArray(issues) ? issues : [];
  const noteList = Array.isArray(notes) ? notes : [];

  return (
    <section aria-labelledby="problems-heading" className="border-t border-slate-200 pt-10">
      <div className="max-w-[70ch]">
        <h2
          id="problems-heading"
          className="text-xl font-bold tracking-tight text-[#1B2838] sm:text-2xl"
        >
          Problems found
        </h2>
        <p className="mt-1 text-sm text-[#1B2838]/75">
          {list.length === 0
            ? 'No inconsistencies were detected in the filings.'
            : `${list.length} ${list.length === 1 ? 'inconsistency' : 'inconsistencies'} found in the underlying filings.`}
        </p>
      </div>

      {list.length > 0 && (
        <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
          {list.map((issue, index) => {
            const hasYear = issue?.year !== null && issue?.year !== undefined;
            const fyLabel = hasYear
              ? `${issue.year}-${String(issue.year + 1).slice(-2)}`
              : 'All years';

            return (
              <li
                key={`${issue?.year ?? 'all'}-${issue?.title ?? index}-${index}`}
                className="py-5"
              >
                <div className="max-w-[70ch] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center border border-[#8A4B08]/35 bg-[#8A4B08]/10 px-2.5 py-0.5 text-xs font-semibold text-[#8A4B08] tabular-nums">
                        Problem · {fyLabel}
                      </span>
                      <h3 className="text-base font-semibold text-[#1B2838]">
                        {issue?.title || 'Data inconsistency'}
                      </h3>
                    </div>

                    {hasYear && (
                      <a
                        href={`#year-${issue.year}`}
                        className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#5B2A66] underline underline-offset-4 hover:text-[#441E4D]"
                      >
                        Jump to {fyLabel}
                      </a>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-[#1B2838]/90">
                    <span className="font-semibold text-[#8A4B08]">What is wrong: </span>
                    {issue?.detail || 'No details provided.'}
                  </p>

                  <p className="text-sm leading-relaxed text-[#1B2838]/85">
                    <span className="font-semibold text-[#1B2838]">Why it matters: </span>
                    {inferWhyItMatters(issue?.title)}
                  </p>

                  <p className="text-sm leading-relaxed text-[#1B2838]/85">
                    <span className="font-semibold text-[#1B2838]">How this page handled it: </span>
                    {issue?.handling || 'Displayed as reported without altering raw records.'}
                  </p>

                  {(issue?.originalValue || issue?.usedValue) && (
                    <p className="text-xs leading-relaxed text-[#1B2838]/75 tabular-nums">
                      {issue.originalValue && (
                        <span>Original: {issue.originalValue}</span>
                      )}
                      {issue.originalValue && issue.usedValue && <span> · </span>}
                      {issue.usedValue && <span>Used: {issue.usedValue}</span>}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {noteList.length > 0 && (
        <div className="mt-8 max-w-[70ch] space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2838]">
            Notes ({noteList.length})
          </h3>
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-4">
            {noteList.map((note, idx) => (
              <li key={`${note?.title ?? idx}-${idx}`} className="py-3.5 text-sm">
                <p className="font-semibold text-[#1B2838]">
                  <span className="mr-2 rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-[#1B2838]/80">
                    Note
                  </span>
                  {note.title}
                </p>
                <p className="mt-1 text-[#1B2838]/80">{note.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

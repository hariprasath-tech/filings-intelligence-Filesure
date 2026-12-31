export default function IssueList({ issues = [] }) {
  const list = Array.isArray(issues) ? issues : [];

  return (
    <section aria-labelledby="issues-heading" className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="issues-heading"
          className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl"
        >
          Issues &amp; Exceptions
        </h2>
        {list.length > 0 && (
          <span className="text-sm font-medium text-amber-800">
            {list.length} {list.length === 1 ? 'item' : 'items'}
          </span>
        )}
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-8">
          <p className="text-base font-medium text-slate-900">
            No problems found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            All reviewed filings and financial figures look consistent.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((issue, index) => (
            <article
              key={`${issue?.year ?? 'na'}-${issue?.title ?? index}-${index}`}
              className="rounded-2xl border border-amber-200/90 bg-amber-50/60 p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-300/60">
                  {issue?.year !== null && issue?.year !== undefined
                    ? issue.year
                    : 'Unspecified year'}
                </span>
                <h3 className="text-base font-semibold text-slate-900 sm:text-lg">
                  {issue?.title || 'Untitled Issue'}
                </h3>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-900/80">
                    What was found
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {issue?.detail || 'No details provided.'}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-900/80">
                    How we handled it
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {issue?.handling || 'No handling notes provided.'}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

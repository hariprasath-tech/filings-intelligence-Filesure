export default function IssueList({ issues = [] }) {
  const list = Array.isArray(issues) ? issues : [];

  return (
    <section aria-labelledby="issues-heading" className="animate-fade-in space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="issues-heading"
          className="text-xl font-semibold tracking-tight text-[#10213A] sm:text-2xl"
        >
          Things to Know About the Numbers
        </h2>
        {list.length > 0 && (
          <span className="text-sm font-medium text-[#B45309]">
            {list.length} {list.length === 1 ? 'note' : 'notes'}
          </span>
        )}
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E1D8] bg-white p-6 text-center shadow-sm sm:p-8">
          <p className="text-base font-medium text-[#10213A]">
            No problems found
          </p>
          <p className="mt-1 text-sm text-[#536175]">
            Every year’s numbers are complete and consistent.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((issue, index) => (
            <article
              key={`${issue?.year ?? 'na'}-${issue?.title ?? index}-${index}`}
              className="rounded-2xl border border-amber-200 bg-[#FFF9EB] p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-300/70">
                  {issue?.year !== null && issue?.year !== undefined
                    ? issue.year
                    : 'Unspecified year'}
                </span>
                <h3 className="text-base font-semibold text-[#10213A] sm:text-lg">
                  {issue?.title || 'Untitled Note'}
                </h3>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#92400E]">
                    What was found
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#2C3B52]">
                    {issue?.detail || 'No extra details were provided.'}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#92400E]">
                    How this page handles it
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#2C3B52]">
                    {issue?.handling ||
                      'Shown as "Not available" and left out of comparisons instead of guessing.'}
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

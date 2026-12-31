import { t } from '../i18n';
import { formatStructuredIssue, formatStructuredNote } from '../i18n/formatters';

export default function IssueList({
  issues = [],
  notes = [],
  rawFilings = [],
  lang = 'en',
}) {
  const list = Array.isArray(issues) ? issues : [];
  const noteList = Array.isArray(notes) ? notes : [];

  return (
    <section aria-labelledby="problems-heading" className="border-t border-slate-200 pt-10">
      <div className="max-w-[70ch]">
        <h2
          id="problems-heading"
          className="text-xl font-bold tracking-tight text-[#1B2838] sm:text-2xl"
        >
          {t(lang, 'problems.heading')}
        </h2>
        <p className="mt-1 text-sm text-[#1B2838]/75">
          {list.length === 0
            ? t(lang, 'problems.none')
            : list.length === 1
              ? t(lang, 'problems.countOne')
              : t(lang, 'problems.countMany', { count: list.length })}
        </p>
      </div>

      {list.length > 0 && (
        <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
          {list.map((issue, index) => {
            const hasYear = issue?.year !== null && issue?.year !== undefined;
            const fyLabel = hasYear
              ? `${issue.year}-${String(issue.year + 1).slice(-2)}`
              : t(lang, 'problems.allYears');
            const localized = formatStructuredIssue(issue, rawFilings, lang);

            return (
              <li
                key={`${issue?.year ?? 'all'}-${issue?.title ?? index}-${index}`}
                className="py-5"
              >
                <div className="max-w-[70ch] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center border border-[#8A4B08]/35 bg-[#8A4B08]/10 px-2.5 py-0.5 text-xs font-semibold text-[#8A4B08] tabular-nums">
                        {t(lang, 'problems.badge', { fy: fyLabel })}
                      </span>
                      <h3 className="text-base font-semibold text-[#1B2838]">
                        {localized.title}
                      </h3>
                    </div>

                    {hasYear && (
                      <a
                        href={`#year-${issue.year}`}
                        className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#5B2A66] underline underline-offset-4 hover:text-[#441E4D]"
                      >
                        {t(lang, 'problems.jumpTo', { fy: fyLabel })}
                      </a>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-[#1B2838]/90">
                    <span className="font-semibold text-[#8A4B08]">
                      {t(lang, 'problems.whatWrong')}{' '}
                    </span>
                    {localized.detail}
                  </p>

                  <p className="text-sm leading-relaxed text-[#1B2838]/85">
                    <span className="font-semibold text-[#1B2838]">
                      {t(lang, 'problems.whyMatters')}{' '}
                    </span>
                    {localized.why}
                  </p>

                  <p className="text-sm leading-relaxed text-[#1B2838]/85">
                    <span className="font-semibold text-[#1B2838]">
                      {t(lang, 'problems.howHandled')}{' '}
                    </span>
                    {localized.handling}
                  </p>

                  {(issue?.originalValue || issue?.usedValue) && (
                    <p className="text-xs leading-relaxed text-[#1B2838]/75 tabular-nums">
                      {issue.originalValue && (
                        <span>
                          {t(lang, 'problems.original', { val: issue.originalValue })}
                        </span>
                      )}
                      {issue.originalValue && issue.usedValue && <span> · </span>}
                      {issue.usedValue && (
                        <span>{t(lang, 'problems.used', { val: issue.usedValue })}</span>
                      )}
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
            {t(lang, 'problems.notesHeading', { count: noteList.length })}
          </h3>
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-4">
            {noteList.map((note, idx) => {
              const localizedNote = formatStructuredNote(note, rawFilings, lang);
              return (
                <li key={`${note?.title ?? idx}-${idx}`} className="py-3.5 text-sm">
                  <p className="font-semibold text-[#1B2838]">
                    <span className="mr-2 rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-[#1B2838]/80">
                      {t(lang, 'problems.noteBadge')}
                    </span>
                    {localizedNote.title}
                  </p>
                  <p className="mt-1 text-[#1B2838]/80">{localizedNote.detail}</p>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

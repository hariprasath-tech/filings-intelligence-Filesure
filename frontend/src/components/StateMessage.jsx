import { t } from '../i18n';

export default function StateMessage({
  type = 'loading',
  title,
  message,
  actionLabel,
  onAction,
  lang = 'en',
}) {
  const defaultTitles = {
    loading: t(lang, 'app.loadingTitle'),
    empty: t(lang, 'app.emptyTitle'),
    error: t(lang, 'app.errorTitle'),
  };

  const defaultMessages = {
    loading: t(lang, 'app.loadingMsg'),
    empty: t(lang, 'app.emptyMsg'),
    error: t(lang, 'app.errorTitle'),
  };

  const isError = type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={type === 'loading' ? 'polite' : 'assertive'}
      className="my-10 max-w-[70ch] border-y border-slate-200 py-8"
    >
      <p
        className="text-xs font-semibold uppercase tracking-wider"
        style={{ color: isError ? '#8A4B08' : '#5B2A66' }}
      >
        {type === 'loading'
          ? 'FileSure'
          : isError
            ? t(lang, 'problems.badge', { fy: '' }).replace(/\s*·\s*$/, '')
            : t(lang, 'app.emptyTitle')}
      </p>

      <h2 className="mt-2 text-xl font-semibold text-[#1B2838]">
        {title || defaultTitles[type] || defaultTitles.loading}
      </h2>

      <p className="mt-2 text-base leading-relaxed text-[#1B2838]/80">
        {message || defaultMessages[type] || defaultMessages.loading}
      </p>

      {onAction && (
        <div className="mt-5">
          <button
            type="button"
            onClick={onAction}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#5B2A66] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#492152]"
          >
            {actionLabel || t(lang, 'app.retry')}
          </button>
        </div>
      )}
    </div>
  );
}

export default function StateMessage({
  type = 'loading',
  title,
  message,
  actionLabel = 'Retry',
  onAction,
}) {
  const defaultTitles = {
    loading: 'Loading company filings',
    empty: 'No filings to display',
    error: 'Could not complete request',
  };

  const defaultMessages = {
    loading: 'Reading the company story from the server.',
    empty: 'No yearly figures or events were found in this filing.',
    error: 'Please check your connection or input and try again.',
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
        {type === 'loading' ? 'Loading' : isError ? 'Problem' : 'Empty'}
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
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}

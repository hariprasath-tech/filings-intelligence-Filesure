const DEFAULT_TITLES = {
  loading: 'Loading company story',
  empty: 'No company data available',
  error: 'Something went wrong',
};

const DEFAULT_MESSAGES = {
  loading:
    'Fetching financial history and filing insights. The server may take a while to wake up.',
  empty:
    'There is no company story to display yet. Try uploading a JSON filing or retrying.',
  error:
    'We could not reach the server. It may still be waking up — please try again in a moment.',
};

export default function StateMessage({
  type = 'loading',
  title,
  message,
  actionLabel = 'Retry',
  onAction,
  onRetry,
}) {
  const handleAction = onAction || onRetry;
  const resolvedTitle = title || DEFAULT_TITLES[type] || DEFAULT_TITLES.loading;
  const resolvedMessage =
    message || DEFAULT_MESSAGES[type] || DEFAULT_MESSAGES.loading;

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'loading' ? 'polite' : 'assertive'}
      className="mx-auto my-12 max-w-lg rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm sm:p-10"
    >
      {type === 'loading' && (
        <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50">
          <span
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent"
          />
        </div>
      )}

      {type === 'error' && (
        <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200">
          <span aria-hidden="true" className="text-lg font-semibold">
            !
          </span>
        </div>
      )}

      {type === 'empty' && (
        <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <span aria-hidden="true" className="text-lg font-semibold">
            —
          </span>
        </div>
      )}

      <h2 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
        {resolvedTitle}
      </h2>

      <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
        {resolvedMessage}
      </p>

      {(type === 'loading' || type === 'error') && (
        <p className="mt-3 text-xs text-slate-500">
          Note: The server may take a while to wake up after a period of
          inactivity.
        </p>
      )}

      {handleAction && (
        <div className="mt-6">
          <button
            type="button"
            onClick={handleAction}
            className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}

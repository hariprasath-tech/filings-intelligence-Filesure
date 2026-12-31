const DEFAULT_TITLES = {
  loading: 'Reading the filings...',
  empty: 'No company story yet',
  error: 'We could not load this story',
};

const DEFAULT_MESSAGES = {
  loading:
    'Turning the numbers and notes into a clear summary. The server may take a moment to wake up.',
  empty:
    'There are no yearly figures or events to show right now. Try uploading a JSON file or retrying.',
  error:
    'The server could not be reached. It may still be waking up — please try again in a moment.',
};

function RisingBarsSvg() {
  return (
    <svg
      width="44"
      height="36"
      viewBox="0 0 44 36"
      fill="none"
      aria-hidden="true"
      className="mx-auto mb-4"
    >
      <rect
        x="4"
        y="16"
        width="8"
        height="16"
        rx="2.5"
        fill="#8D4B9E"
        className="animate-bar-1"
      />
      <rect
        x="18"
        y="10"
        width="8"
        height="22"
        rx="2.5"
        fill="#0F766E"
        className="animate-bar-2"
      />
      <rect
        x="32"
        y="4"
        width="8"
        height="28"
        rx="2.5"
        fill="#8D4B9E"
        className="animate-bar-3"
      />
    </svg>
  );
}

function LoadingSkeleton() {
  return (
    <div aria-hidden="true" className="mt-8 space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="animate-pulse rounded-2xl border border-[#E7E1D8] bg-white p-6 shadow-sm"
          >
            <div className="h-3 w-24 rounded bg-[#ECE6DD]" />
            <div className="mt-4 h-7 w-32 rounded bg-[#E4DDD2]" />
            <div className="mt-4 h-3.5 w-40 rounded bg-[#F1ECE4]" />
          </div>
        ))}
      </div>

      <div className="animate-pulse rounded-2xl border border-[#E7E1D8] bg-white p-6 shadow-sm">
        <div className="h-4 w-44 rounded bg-[#E4DDD2]" />
        <div className="mt-6 h-48 w-full rounded-xl bg-[#F5F1EA]" />
      </div>
    </div>
  );
}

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
      className="animate-fade-in"
    >
      <div className="mx-auto my-8 max-w-lg rounded-2xl border border-[#E7E1D8] bg-white p-7 text-center shadow-sm sm:p-9">
        {type === 'loading' && <RisingBarsSvg />}

        {type === 'error' && (
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#FDF2F1] text-[#D94F45] ring-1 ring-inset ring-[#F3C6C2]">
            <span aria-hidden="true" className="text-lg font-semibold">
              !
            </span>
          </div>
        )}

        {type === 'empty' && (
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#F4F0EA] text-[#536175]">
            <span aria-hidden="true" className="text-lg font-semibold">
              —
            </span>
          </div>
        )}

        <h2 className="text-lg font-semibold tracking-tight text-[#10213A] sm:text-xl">
          {resolvedTitle}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-[#42526B] sm:text-base">
          {resolvedMessage}
        </p>

        {(type === 'loading' || type === 'error') && (
          <p className="mt-3 text-xs text-[#64748B]">
            Server is waking up if it was idle — this can take up to a minute.
          </p>
        )}

        {handleAction && (
          <div className="mt-6">
            <button
              type="button"
              onClick={handleAction}
              className="inline-flex items-center justify-center rounded-xl bg-[#8D4B9E] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#763B85] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8D4B9E] focus-visible:ring-offset-2"
            >
              {actionLabel}
            </button>
          </div>
        )}
      </div>

      {type === 'loading' && <LoadingSkeleton />}
    </div>
  );
}

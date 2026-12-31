function formatINR(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return 'Not available';
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function getYearOverYearChange(current, previous) {
  if (
    current === null ||
    current === undefined ||
    previous === null ||
    previous === undefined
  ) {
    return null;
  }

  const currNum = Number(current);
  const prevNum = Number(previous);
  if (!Number.isFinite(currNum) || !Number.isFinite(prevNum)) {
    return null;
  }

  const diff = currNum - prevNum;
  const sign = diff > 0 ? '+' : diff < 0 ? '-' : '';
  const formattedDiff = formatINR(Math.abs(diff));

  if (prevNum === 0) {
    return {
      diff,
      label: `${sign}${formattedDiff} vs prev. year`,
    };
  }

  const pct = ((diff / Math.abs(prevNum)) * 100).toFixed(1);
  const pctSign = diff > 0 ? '+' : '';
  return {
    diff,
    label: `${sign}${formattedDiff} (${pctSign}${pct}%) vs prev. year`,
  };
}

export default function SummaryCards({ years = [], issues = [] }) {
  const sortedYears = [...(Array.isArray(years) ? years : [])]
    .filter((item) => item && item.year !== null && item.year !== undefined)
    .sort((a, b) => Number(a.year) - Number(b.year));

  const latest = sortedYears[sortedYears.length - 1] ?? null;
  const previous = sortedYears[sortedYears.length - 2] ?? null;

  const latestRevenue = latest?.revenue ?? null;
  const latestProfit = latest?.profit ?? null;

  const revenueChange = getYearOverYearChange(
    latestRevenue,
    previous?.revenue ?? null
  );
  const profitChange = getYearOverYearChange(
    latestProfit,
    previous?.profit ?? null
  );

  const issueCount = Array.isArray(issues) ? issues.length : 0;

  const cards = [
    {
      label: latest?.year ? `Latest Revenue (${latest.year})` : 'Latest Revenue',
      value: formatINR(latestRevenue),
      isMissing: latestRevenue === null || latestRevenue === undefined,
      subtext: revenueChange
        ? revenueChange.label
        : previous
          ? 'Previous year change unavailable'
          : 'No previous year data',
      highlightChange: revenueChange,
    },
    {
      label: latest?.year ? `Latest Profit (${latest.year})` : 'Latest Profit',
      value: formatINR(latestProfit),
      isMissing: latestProfit === null || latestProfit === undefined,
      subtext: profitChange
        ? profitChange.label
        : previous
          ? 'Previous year change unavailable'
          : 'No previous year data',
      highlightChange: profitChange,
    },
    {
      label: 'Number of Issues',
      value: String(issueCount),
      isMissing: false,
      subtext:
        issueCount === 0
          ? 'No issues detected across filings'
          : issueCount === 1
            ? '1 issue flagged for review'
            : `${issueCount} issues flagged for review`,
      highlightChange: null,
    },
  ];

  return (
    <section aria-label="Key financial summary">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {card.label}
            </p>

            <p
              className={`mt-3 text-2xl font-semibold tracking-tight sm:text-3xl ${
                card.isMissing ? 'text-slate-400' : 'text-slate-900'
              }`}
            >
              {card.value}
            </p>

            <p
              className={`mt-3 text-sm font-medium ${
                card.highlightChange
                  ? card.highlightChange.diff >= 0
                    ? 'text-indigo-600'
                    : 'text-slate-600'
                  : 'text-slate-500'
              }`}
            >
              {card.subtext}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

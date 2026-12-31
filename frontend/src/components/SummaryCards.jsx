function formatNumber(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return 'Not available';
  }

  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function getComparisonSentence(label, current, previous) {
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
  if (diff === 0) {
    return {
      tone: 'neutral',
      text: `${label} stayed the same as last year`,
    };
  }

  if (prevNum === 0) {
    return {
      tone: diff > 0 ? 'growth' : 'loss',
      text:
        diff > 0
          ? `${label} rose by ${formatNumber(diff)} over last year`
          : `${label} fell by ${formatNumber(Math.abs(diff))} from last year`,
    };
  }

  const pct = Math.abs((diff / Math.abs(prevNum)) * 100).toFixed(1);
  return {
    tone: diff > 0 ? 'growth' : 'loss',
    text:
      diff > 0
        ? `${label} grew ${pct}% over last year`
        : `${label} fell ${pct}% from last year`,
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

  const salesSentence = getComparisonSentence(
    'Sales',
    latestRevenue,
    previous?.revenue ?? null
  );
  const profitSentence = getComparisonSentence(
    'Profit',
    latestProfit,
    previous?.profit ?? null
  );

  const issueCount = Array.isArray(issues) ? issues.length : 0;

  const isLoss =
    latestProfit !== null &&
    latestProfit !== undefined &&
    Number.isFinite(Number(latestProfit)) &&
    Number(latestProfit) < 0;

  const cards = [
    {
      label: latest?.year ? `Sales in ${latest.year}` : 'Latest Sales',
      value: formatNumber(latestRevenue),
      isMissing: latestRevenue === null || latestRevenue === undefined,
      isLoss: false,
      subtext: salesSentence
        ? salesSentence.text
        : previous
          ? 'Last year’s figure is not available to compare'
          : 'First year on record',
      tone: salesSentence?.tone || 'neutral',
    },
    {
      label: latest?.year ? `Profit in ${latest.year}` : 'Latest Profit',
      value: formatNumber(latestProfit),
      isMissing: latestProfit === null || latestProfit === undefined,
      isLoss,
      subtext: profitSentence
        ? profitSentence.text
        : previous
          ? 'Last year’s figure is not available to compare'
          : 'First year on record',
      tone: isLoss ? 'loss' : profitSentence?.tone || 'neutral',
    },
    {
      label: 'Data Notes',
      value: String(issueCount),
      isMissing: false,
      isLoss: false,
      subtext:
        issueCount === 0
          ? 'Everything in the filings looks complete'
          : issueCount === 1
            ? '1 item needed special handling'
            : `${issueCount} items needed special handling`,
      tone: issueCount > 0 ? 'amber' : 'growth',
    },
  ];

  const toneClass = {
    growth: 'text-[#0F766E]',
    loss: 'text-[#D94F45]',
    amber: 'text-[#B45309]',
    neutral: 'text-[#536175]',
  };

  return (
    <section aria-label="Key financial summary" className="animate-fade-in">
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[#E7E1D8] bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[#536175]">
              {card.label}
            </p>

            <p
              className={`mt-3 text-2xl font-semibold tracking-tight sm:text-3xl ${
                card.isMissing
                  ? 'text-[#7B8798]'
                  : card.isLoss
                    ? 'text-[#D94F45]'
                    : 'text-[#10213A]'
              }`}
            >
              {card.value}
            </p>

            <p className={`mt-3 text-sm font-medium ${toneClass[card.tone]}`}>
              {card.subtext}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

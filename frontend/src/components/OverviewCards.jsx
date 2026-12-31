function formatIndianAmount(valueInLakhs, unit = 'lakhs') {
  if (
    valueInLakhs === null ||
    valueInLakhs === undefined ||
    !Number.isFinite(Number(valueInLakhs))
  ) {
    return 'Not available';
  }

  const num = Number(valueInLakhs);
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  if (unit === 'lakhs' && abs >= 100) {
    const crores = abs / 100;
    const formatted = new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 2,
    }).format(crores);
    return `${sign}₹${formatted} crore`;
  }

  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(abs);
  return `${sign}₹${formatted} ${unit === 'lakhs' ? 'lakh' : unit}`;
}

function getComparisonNote(latest, previous, field) {
  if (!latest) return 'No reliable filing available';
  if (!previous) return 'First year on record';

  const prevLabel = previous.financialYear || String(previous.year);

  if (previous.unreliable) {
    return `Not compared with ${prevLabel} (unreliable)`;
  }

  if (
    latest[field] === null ||
    latest[field] === undefined ||
    previous[field] === null ||
    previous[field] === undefined
  ) {
    return `Not compared with ${prevLabel} (missing figure)`;
  }

  const curr = Number(latest[field]);
  const prev = Number(previous[field]);
  if (!Number.isFinite(curr) || !Number.isFinite(prev) || prev === 0) {
    return `Prior year (${prevLabel}) figure: ${formatIndianAmount(previous[field], previous.unit)}`;
  }

  const pct = (((curr - prev) / Math.abs(prev)) * 100).toFixed(1);
  const direction = curr > prev ? 'up' : curr < prev ? 'down' : 'unchanged';
  if (direction === 'unchanged') {
    return `Unchanged vs ${prevLabel}`;
  }
  return `${direction === 'up' ? '+' : ''}${pct}% vs ${prevLabel}`;
}

export default function OverviewCards({ years = [], issues = [] }) {
  const sortedYears = [...(Array.isArray(years) ? years : [])]
    .filter((item) => item && item.year !== null && item.year !== undefined)
    .sort((a, b) => Number(a.year) - Number(b.year));

  const reliableYears = sortedYears.filter(
    (y) => !y.unreliable && (y.revenue !== null || y.profit !== null)
  );
  const latestReliable = reliableYears[reliableYears.length - 1] ?? null;

  const latestIndex = latestReliable
    ? sortedYears.findIndex((y) => y.year === latestReliable.year)
    : -1;
  const previousYear = latestIndex > 0 ? sortedYears[latestIndex - 1] : null;

  const reliableFy = latestReliable
    ? latestReliable.financialYear || String(latestReliable.year)
    : 'Not available';

  const issueCount = Array.isArray(issues) ? issues.length : 0;
  const isLoss =
    latestReliable?.profit !== null &&
    latestReliable?.profit !== undefined &&
    Number(latestReliable.profit) < 0;

  const healthLabel = !latestReliable
    ? 'No reliable accounts available'
    : latestReliable.profit === null
      ? `Revenue reported in ${reliableFy}; profit not available`
      : isLoss
        ? `Loss-making in ${reliableFy}`
        : `Profitable in ${reliableFy}`;

  const cards = [
    {
      title: `Latest reliable revenue · ${reliableFy}`,
      value: formatIndianAmount(latestReliable?.revenue, latestReliable?.unit),
      note: getComparisonNote(latestReliable, previousYear, 'revenue'),
      isAmber: Boolean(previousYear?.unreliable),
    },
    {
      title: `Latest reliable ${isLoss ? 'loss' : 'profit'} · ${reliableFy}`,
      value: formatIndianAmount(latestReliable?.profit, latestReliable?.unit),
      note: getComparisonNote(latestReliable, previousYear, 'profit'),
      isAmber: Boolean(previousYear?.unreliable),
    },
    {
      title: `Data problems · Through ${reliableFy}`,
      value: String(issueCount),
      note:
        issueCount === 0
          ? 'No inconsistencies found'
          : `${issueCount} ${issueCount === 1 ? 'problem' : 'problems'} flagged below`,
      isAmber: issueCount > 0,
    },
  ];

  return (
    <div className="mt-8 space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.title}
            className="border border-slate-200 bg-white p-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B2838]/75 tabular-nums">
              {card.title}
            </p>
            <p className="mt-2.5 text-2xl font-bold text-[#1B2838] tabular-nums">
              {card.value}
            </p>
            <p
              className="mt-2 text-xs font-medium leading-relaxed"
              style={{ color: card.isAmber ? '#8A4B08' : '#5B2A66' }}
            >
              {card.note}
            </p>
          </div>
        ))}
      </div>

      {/* Company health summary with source year */}
      <div className="max-w-[70ch] border-l-4 border-[#5B2A66] bg-slate-50 px-4 py-3.5 text-sm text-[#1B2838]">
        <p className="font-semibold">
          Company health: {healthLabel}
        </p>
        <p className="mt-1 text-xs text-[#1B2838]/80 tabular-nums">
          Source year: {reliableFy}
          {latestReliable?.source?.label
            ? ` · ${latestReliable.source.label}`
            : ''}
          {latestReliable?.source?.id ? ` (${latestReliable.source.id})` : ''}
        </p>
      </div>
    </div>
  );
}

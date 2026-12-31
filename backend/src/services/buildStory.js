import {
  detectIssues,
  detectNotes,
  formatReadableDate,
  parseFilingDate,
  resolveStartYear,
  toLakhs,
} from './detectIssues.js';

function formatFilingEvent(filing) {
  const form = filing.form;
  const dateLabel = formatReadableDate(filing.filed);

  switch (form) {
    case 'Incorporation': {
      const dirs = Array.isArray(filing.directors)
        ? filing.directors.join(' and ')
        : 'founding directors';
      return `Company started with ${dirs} (capital INR ${filing.capital_inr ?? 'Not available'}) — filed ${dateLabel}.`;
    }
    case 'Accounts': {
      const rev = filing.revenue ?? 'Not available';
      const prof = filing.profit ?? 'Not available';
      const unit = filing.unit ? ` ${filing.unit}` : '';
      const revTag = filing.note ? ` (${filing.note})` : '';
      return `Accounts filed ${dateLabel}${revTag}: revenue ${rev}${unit}, profit ${prof}${unit}.`;
    }
    case 'Annual return':
      return `Annual return filed ${dateLabel} (${filing.shareholders ?? 'Not available'} shareholders).`;
    case 'Share allotment':
      return `Issued ${filing.shares ?? 'Not available'} new shares, raising INR ${filing.raised_inr ?? 'Not available'} — filed ${dateLabel}.`;
    case 'Loan registered':
      return `Registered loan of INR ${filing.amount_inr ?? 'Not available'} with ${filing.lender || 'lender'} — filed ${dateLabel}.`;
    case 'Loan repaid':
      return `Recorded loan repayment of INR ${filing.amount_inr ?? 'Not available'} to ${filing.lender || 'lender'} — filed ${dateLabel}.`;
    case 'Director joined':
      return `${filing.name || 'A director'} joined the board — filed ${dateLabel}.`;
    case 'Director left':
      return `${filing.name || 'A director'} stepped down from the board — filed ${dateLabel}.`;
    default:
      return `${form} filed ${dateLabel}.`;
  }
}

/**
 * Pure function that builds the canonical story shape expected by frontend/src/api/client.js:
 * { company: { name }, summary, summaryPoints: { doing, changed, watch }, years: [...], issues }
 */
export function buildStory(payload) {
  const companyName =
    typeof payload?.company === 'string'
      ? payload.company.trim()
      : typeof payload?.company?.name === 'string'
        ? payload.company.name.trim()
        : 'Unknown Company';

  const rawFilings = Array.isArray(payload?.filings) ? payload.filings : [];

  // Deduplicate exact duplicate filing IDs while preserving order
  const seenIds = new Set();
  const dedupedFilings = [];
  for (const filing of rawFilings) {
    if (filing?.id) {
      if (seenIds.has(filing.id)) continue;
      seenIds.add(filing.id);
    }
    dedupedFilings.push(filing);
  }

  // Sort chronologically by parsed filed date
  const sortedFilings = [...dedupedFilings].sort((a, b) => {
    const ta = parseFilingDate(a?.filed)?.timestamp ?? 0;
    const tb = parseFilingDate(b?.filed)?.timestamp ?? 0;
    return ta - tb;
  });

  const yearMap = new Map();
  const ensureYear = (year) => {
    if (!yearMap.has(year)) {
      yearMap.set(year, {
        year,
        financialYear: `${year}-${String(year + 1).slice(-2)}`,
        revenue: null,
        profit: null,
        unit: 'lakhs',
        originalRevenue: null,
        originalProfit: null,
        originalUnit: null,
        unreliable: false,
        source: null,
        events: [],
        _latestAccTs: -1,
      });
    }
    return yearMap.get(year);
  };

  for (const filing of sortedFilings) {
    const year = resolveStartYear(filing);
    if (year === null) continue;
    const bucket = ensureYear(year);
    bucket.events.push({
      id: filing.id || null,
      label: formatFilingEvent(filing),
    });

    if (filing.form === 'Accounts') {
      const ts = parseFilingDate(filing.filed)?.timestamp ?? 0;
      if (ts >= bucket._latestAccTs) {
        bucket._latestAccTs = ts;
        bucket.financialYear = filing.financial_year || bucket.financialYear;
        bucket.revenue = toLakhs(filing.revenue, filing.unit);
        bucket.profit = toLakhs(filing.profit, filing.unit);
        bucket.originalRevenue = filing.revenue ?? null;
        bucket.originalProfit = filing.profit ?? null;
        bucket.originalUnit = filing.unit || 'lakhs';
        bucket.source = {
          id: filing.id || null,
          label: `Accounts filed ${formatReadableDate(filing.filed)}`,
        };
      }
    }
  }

  // Fill any missing years between min and max year with null revenue/profit
  const allYears = [...yearMap.keys()].sort((a, b) => a - b);
  if (allYears.length >= 2) {
    for (let y = allYears[0]; y <= allYears[allYears.length - 1]; y += 1) {
      ensureYear(y);
    }
  }

  const issues = detectIssues(payload);
  const notes = detectNotes(payload);

  // Mark years with an unusual drop as unreliable so they are shown but excluded from comparisons
  const unreliableYears = new Set(
    issues
      .filter((issue) => /Unusual revenue drop/i.test(issue.title) && issue.year !== null)
      .map((issue) => issue.year)
  );

  const years = [...yearMap.values()]
    .sort((a, b) => a.year - b.year)
    .map(
      ({
        year,
        financialYear,
        revenue,
        profit,
        unit,
        originalRevenue,
        originalProfit,
        originalUnit,
        source,
        events,
      }) => ({
        year,
        financialYear,
        revenue,
        profit,
        unit,
        originalRevenue,
        originalProfit,
        originalUnit,
        unreliable: unreliableYears.has(year),
        source,
        events: events.map((e) => e.label),
      })
    );

  // Simple rule-based one-minute summary (no invented facts)
  const reliableYears = years.filter(
    (y) => y.revenue !== null && y.profit !== null && !y.unreliable
  );
  const firstReliable = reliableYears[0] ?? null;
  const latestReliable = reliableYears[reliableYears.length - 1] ?? null;
  const previousYear = years[years.length - 2] ?? null;

  let doing = `${companyName} has filings from ${years[0]?.year ?? 'N/A'} to ${years[years.length - 1]?.year ?? 'N/A'}.`;
  if (latestReliable) {
    const statusWord =
      latestReliable.profit > 0
        ? `profitable (${latestReliable.profit} lakhs profit)`
        : latestReliable.profit < 0
          ? `at a loss (${latestReliable.profit} lakhs)`
          : 'breaking even';
    doing = `In ${latestReliable.financialYear}, ${companyName} reported ${latestReliable.revenue} lakhs in revenue and was ${statusWord}.`;
  }

  let changed = 'Only one reliable year of accounts is available to compare.';
  if (latestReliable && previousYear && (previousYear.unreliable || previousYear.revenue === null)) {
    changed = `The prior year (${previousYear.financialYear}) is ${previousYear.unreliable ? 'marked unreliable' : 'missing'}, so no year-over-year comparison is made against it.`;
    if (firstReliable && firstReliable.year !== latestReliable.year) {
      changed += ` Since ${firstReliable.financialYear}, reported revenue moved from ${firstReliable.revenue} lakhs to ${latestReliable.revenue} lakhs.`;
    }
  } else if (firstReliable && latestReliable && firstReliable.year !== latestReliable.year) {
    changed = `From ${firstReliable.financialYear} to ${latestReliable.financialYear}, revenue moved from ${firstReliable.revenue} lakhs to ${latestReliable.revenue} lakhs.`;
  }

  const isMoneyIssue = (issue) =>
    /Unusual revenue|Missing accounts|Revised accounts|Mixed monetary units/i.test(
      issue?.title || ''
    );
  const prioritizedIssues = [
    ...issues.filter(isMoneyIssue),
    ...issues.filter((i) => !isMoneyIssue(i)),
  ];

  const watch =
    prioritizedIssues.length === 0
      ? 'No data gaps or filing conflicts were found.'
      : `${prioritizedIssues.length} data ${prioritizedIssues.length === 1 ? 'issue needs' : 'issues need'} attention: ${prioritizedIssues
          .slice(0, 3)
          .map((i) => i.title)
          .join('; ')}.`;

  return {
    company: { name: companyName },
    summary: `${doing} ${changed}`,
    summaryPoints: {
      doing,
      changed,
      watch,
    },
    years,
    issues,
    notes,
    rawFilings,
  };
}

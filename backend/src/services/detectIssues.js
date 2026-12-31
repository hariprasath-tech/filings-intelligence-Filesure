const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Parses ISO (YYYY-MM-DD) or DD/MM/YYYY dates into { year, month, day, timestamp, isNonIso }.
 */
export function parseFilingDate(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    ) {
      return { year, month, day, timestamp: date.getTime(), isNonIso: false };
    }
    return null;
  }

  const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    ) {
      return { year, month, day, timestamp: date.getTime(), isNonIso: true };
    }
    return null;
  }

  return null;
}

/**
 * Formats a filing date into a readable string like "30 Oct 2025".
 */
export function formatReadableDate(value) {
  const parsed = parseFilingDate(value);
  if (!parsed) return value || 'unknown date';
  return `${parsed.day} ${MONTHS[parsed.month - 1]} ${parsed.year}`;
}

/**
 * Extracts the starting numeric year from a financial_year like "2016-17" -> 2016,
 * or falls back to the Indian FY (Apr-Mar) of the filed date.
 */
export function resolveStartYear(filing) {
  if (typeof filing?.financial_year === 'string') {
    const match = /^(\d{4})/.exec(filing.financial_year.trim());
    if (match) return Number(match[1]);
  }
  const parsed = parseFilingDate(filing?.filed);
  if (!parsed) return null;
  return parsed.month >= 4 ? parsed.year : parsed.year - 1;
}

/**
 * Converts a monetary amount from rupees / lakhs / crores into lakhs.
 * Returns null if the value is missing or not a finite number.
 */
export function toLakhs(value, unit = 'lakhs') {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;

  const normalizedUnit = String(unit || 'lakhs').trim().toLowerCase();
  if (normalizedUnit === 'rupees' || normalizedUnit === 'inr') {
    return Number((num / 100000).toFixed(4));
  }
  if (normalizedUnit === 'crores' || normalizedUnit === 'crore') {
    return Number((num * 100).toFixed(4));
  }
  return num;
}

/**
 * Pure function that inspects raw filings and returns detected data issues
 * in the shape: [{ year, title, detail, handling, originalValue?, usedValue? }].
 */
export function detectIssues(payload) {
  const filings = Array.isArray(payload?.filings) ? payload.filings : [];
  const issues = [];

  // 1. Duplicate filing IDs & non-ISO dates
  const seenIds = new Map();
  let hasNonIsoDate = false;
  for (const filing of filings) {
    const id = filing?.id;
    const year = resolveStartYear(filing);
    const parsedDate = parseFilingDate(filing?.filed);

    if (parsedDate?.isNonIso && !hasNonIsoDate) {
      hasNonIsoDate = true;
      issues.push({
        year,
        title: `Non-standard date format on ${id || filing.form}`,
        detail: `Filing ${id || ''} used "${filing.filed}" (DD/MM/YYYY) instead of YYYY-MM-DD.`,
        handling: 'Parsed DD/MM/YYYY safely for sorting without changing the stored record.',
        originalValue: filing.filed,
        usedValue: `${parsedDate.year}-${String(parsedDate.month).padStart(2, '0')}-${String(parsedDate.day).padStart(2, '0')}`,
      });
    }

    if (id) {
      if (seenIds.has(id)) {
        issues.push({
          year,
          title: `Duplicate filing ID (${id})`,
          detail: `Filing ${id} (${filing.form}) appears more than once for ${filing.financial_year || year}.`,
          handling: 'Counted only once so the year’s figures are not doubled.',
        });
      } else {
        seenIds.set(id, filing);
      }
    }
  }

  // 2. Mixed units across Accounts filings
  const accounts = filings.filter((f) => f?.form === 'Accounts');
  const units = new Set(
    accounts.map((a) => String(a.unit || '').trim().toLowerCase()).filter(Boolean)
  );
  if (units.size > 1) {
    const converted = accounts
      .filter((a) => a.unit && a.unit.toLowerCase() !== 'lakhs')
      .map(
        (a) =>
          `${a.financial_year || resolveStartYear(a)}: ${a.revenue} ${a.unit} → ${toLakhs(a.revenue, a.unit)} lakhs`
      );
    issues.push({
      year: null,
      title: 'Mixed monetary units across filings',
      detail: `Accounts filings use multiple units (${[...units].join(', ')}).`,
      handling: 'Converted all Accounts figures to lakhs for one consistent unit while keeping original values visible.',
      originalValue: accounts
        .filter((a) => a.unit && a.unit.toLowerCase() !== 'lakhs')
        .map((a) => `${a.financial_year}: ${a.revenue} ${a.unit}`)
        .join('; '),
      usedValue: converted.join('; '),
    });
  }

  // 3. Revised or conflicting Accounts filings for the same financial year
  const accountsByYear = new Map();
  for (const acc of accounts) {
    const y = resolveStartYear(acc);
    if (y === null) continue;
    if (!accountsByYear.has(y)) accountsByYear.set(y, []);
    accountsByYear.get(y).push(acc);
  }

  for (const [year, list] of accountsByYear.entries()) {
    const uniqueIds = new Set(list.map((a) => a.id).filter(Boolean));
    if (uniqueIds.size > 1) {
      const sorted = [...list].sort(
        (a, b) =>
          (parseFilingDate(a.filed)?.timestamp ?? 0) -
          (parseFilingDate(b.filed)?.timestamp ?? 0)
      );
      const first = sorted[0];
      const latest = sorted[sorted.length - 1];
      issues.push({
        year,
        title: `Revised accounts filed for ${latest.financial_year || year}`,
        detail: `${first.id} (${formatReadableDate(first.filed)}) was replaced by revised filing ${latest.id} (${formatReadableDate(latest.filed)}).`,
        handling: `Used the later revised filing (${latest.id}) for this year’s numbers and noted the revision in the timeline.`,
        originalValue: `${first.id}: revenue ${first.revenue} ${first.unit}, profit ${first.profit} ${first.unit}`,
        usedValue: `${latest.id}: revenue ${latest.revenue} ${latest.unit}, profit ${latest.profit} ${latest.unit}`,
      });
    }
  }

  // 4. Year gaps between earliest and latest Accounts years
  const accountYears = [...accountsByYear.keys()].sort((a, b) => a - b);
  if (accountYears.length >= 2) {
    for (let y = accountYears[0] + 1; y < accountYears[accountYears.length - 1]; y += 1) {
      if (!accountsByYear.has(y)) {
        issues.push({
          year: y,
          title: `Missing accounts for ${y}-${String(y + 1).slice(-2)}`,
          detail: `No Accounts filing was found for financial year ${y}-${String(y + 1).slice(-2)}.`,
          handling: 'Shown as "Not available" with a gap on the chart rather than 0, and left out of comparisons.',
        });
      }
    }
  }

  // 5. Out-of-order loan repayment before loan registration
  const loanReg = filings.find((f) => f?.form === 'Loan registered');
  const loanRepaid = filings.find((f) => f?.form === 'Loan repaid');
  if (loanReg && loanRepaid) {
    const regDate = parseFilingDate(loanReg.filed);
    const repaidDate = parseFilingDate(loanRepaid.filed);
    if (regDate && repaidDate && repaidDate.timestamp < regDate.timestamp) {
      issues.push({
        year: resolveStartYear(loanRepaid),
        title: 'Loan repayment dated before loan registration',
        detail: `${loanRepaid.id} ("Loan repaid" on ${formatReadableDate(loanRepaid.filed)}) is dated earlier than ${loanReg.id} ("Loan registered" on ${formatReadableDate(loanReg.filed)}). Because ID ${loanRepaid.id} suggests a later filing than ${loanReg.id}, the date may be wrong.`,
        handling: 'Kept both dates as filed without correcting them, and sorted the timeline by date.',
      });
    }
  }

  // 6. Sudden drop across consecutive Accounts years (< 20%) — 2024-25 jump is noted as a side effect
  const resolvedAccounts = accountYears.map((y) => {
    const list = accountsByYear.get(y);
    const latest = [...list].sort(
      (a, b) =>
        (parseFilingDate(a.filed)?.timestamp ?? 0) -
        (parseFilingDate(b.filed)?.timestamp ?? 0)
    )[list.length - 1];
    return {
      year: y,
      filing: latest,
      revenueLakhs: toLakhs(latest.revenue, latest.unit),
    };
  });

  for (let i = 1; i < resolvedAccounts.length; i += 1) {
    const prev = resolvedAccounts[i - 1];
    const curr = resolvedAccounts[i];
    if (
      prev.revenueLakhs !== null &&
      curr.revenueLakhs !== null &&
      prev.revenueLakhs > 0 &&
      curr.revenueLakhs > 0
    ) {
      const ratio = curr.revenueLakhs / prev.revenueLakhs;
      if (ratio < 0.2) {
        const next = resolvedAccounts[i + 1];
        const nextNote =
          next && next.revenueLakhs / curr.revenueLakhs > 5
            ? ` As a side effect, ${next.filing.financial_year || next.year} (${next.revenueLakhs} lakhs) appears as a sharp jump when compared with this year.`
            : '';
        issues.push({
          year: curr.year,
          title: `Unusual revenue drop in ${curr.filing.financial_year || curr.year}`,
          detail: `${curr.filing.id} reports ${curr.filing.revenue} ${curr.filing.unit} (${curr.revenueLakhs} lakhs) vs ${prev.revenueLakhs} lakhs in ${prev.filing.financial_year || prev.year}.${nextNote}`,
          handling:
            'Shown as reported and marked unreliable, so it is left out of year-over-year comparisons.',
        });
      }
    }
  }

  return issues;
}

/**
 * Pure function that returns contextual notes (not counted as problems).
 */
export function detectNotes(payload) {
  const filings = Array.isArray(payload?.filings) ? payload.filings : [];
  const notes = [];

  const accounts = filings.filter((f) => f?.form === 'Accounts');
  const accountsByYear = new Map();
  for (const acc of accounts) {
    const y = resolveStartYear(acc);
    if (y === null) continue;
    if (!accountsByYear.has(y)) accountsByYear.set(y, []);
    accountsByYear.get(y).push(acc);
  }
  const accountYears = [...accountsByYear.keys()].sort((a, b) => a - b);
  const incFiling = filings.find((f) => f?.form === 'Incorporation');
  const incDate = incFiling ? parseFilingDate(incFiling.filed) : null;

  if (accountYears.length >= 2) {
    const firstY = accountYears[0];
    const secondY = accountYears[1];
    const firstList = accountsByYear.get(firstY);
    const secondList = accountsByYear.get(secondY);
    const firstRev = toLakhs(firstList[firstList.length - 1].revenue, firstList[firstList.length - 1].unit);
    const secondRev = toLakhs(secondList[secondList.length - 1].revenue, secondList[secondList.length - 1].unit);

    if (firstRev > 0 && secondRev / firstRev > 5 && incDate) {
      notes.push({
        year: secondY,
        title: `Revenue jump in ${secondList[0].financial_year || secondY} follows partial first year`,
        detail: `${secondList[0].financial_year || secondY} (${secondRev} lakhs) follows a first year (${firstList[0].financial_year || firstY}: ${firstRev} lakhs) that started on ${formatReadableDate(incFiling.filed)}.`,
      });
    }
  }

  const annualReturnYears = filings
    .filter((f) => f?.form === 'Annual return' && f?.financial_year)
    .map((f) => f.financial_year);
  if (annualReturnYears.length > 0 && annualReturnYears.length < accountYears.length) {
    notes.push({
      year: null,
      title: 'Annual return coverage',
      detail: `Annual returns appear only for ${annualReturnYears.join(', ')} in this data.`,
    });
  }

  return notes;
}

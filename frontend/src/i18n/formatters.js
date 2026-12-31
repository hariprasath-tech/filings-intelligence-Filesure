import { t } from './index';

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatDateReadable(value) {
  if (typeof value !== 'string') return value || '';
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (iso) return `${Number(iso[3])} ${MONTHS[Number(iso[2]) - 1]} ${iso[1]}`;
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (dmy) return `${Number(dmy[1])} ${MONTHS[Number(dmy[2]) - 1]} ${dmy[3]}`;
  return value;
}

function toLakhs(value, unit = 'lakhs') {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  const u = String(unit || 'lakhs').trim().toLowerCase();
  if (u === 'rupees' || u === 'inr') return Number((num / 100000).toFixed(4));
  if (u === 'crores' || u === 'crore') return Number((num * 100).toFixed(4));
  return num;
}

function getFyFromFiling(f) {
  if (typeof f?.financial_year === 'string' && /^\d{4}/.test(f.financial_year)) {
    return f.financial_year;
  }
  const iso = /^(\d{4})-(\d{2})/.exec(f?.filed || '');
  if (iso) {
    const y = Number(iso[1]);
    const m = Number(iso[2]);
    const start = m >= 4 ? y : y - 1;
    return `${start}-${String(start + 1).slice(-2)}`;
  }
  return '';
}

/**
 * Formats a raw filing record into a localized plain-English sentence using
 * dictionary placeholders (never translating finished English strings).
 */
export function formatStructuredEvent(filing, lang) {
  const date = formatDateReadable(filing?.filed);
  switch (filing?.form) {
    case 'Incorporation':
      return t(lang, 'event.incorporation', {
        directors: Array.isArray(filing.directors) ? filing.directors.join(', ') : '',
        capital: filing.capital_inr ?? t(lang, 'app.notAvailable'),
        date,
      });
    case 'Accounts':
      return t(lang, 'event.accounts', {
        date,
        note: filing.note ? ` (${filing.note})` : '',
        revenue: filing.revenue ?? t(lang, 'app.notAvailable'),
        profit: filing.profit ?? t(lang, 'app.notAvailable'),
        unit: filing.unit || 'lakhs',
      });
    case 'Annual return':
      return t(lang, 'event.annualReturn', {
        date,
        shareholders: filing.shareholders ?? t(lang, 'app.notAvailable'),
      });
    case 'Share allotment':
      return t(lang, 'event.shareAllotment', {
        shares: filing.shares ?? t(lang, 'app.notAvailable'),
        raised: filing.raised_inr ?? t(lang, 'app.notAvailable'),
        date,
      });
    case 'Loan registered':
      return t(lang, 'event.loanRegistered', {
        amount: filing.amount_inr ?? t(lang, 'app.notAvailable'),
        lender: filing.lender || '',
        date,
      });
    case 'Loan repaid':
      return t(lang, 'event.loanRepaid', {
        amount: filing.amount_inr ?? t(lang, 'app.notAvailable'),
        lender: filing.lender || '',
        date,
      });
    case 'Director joined':
      return t(lang, 'event.directorJoined', { name: filing.name || '', date });
    case 'Director left':
      return t(lang, 'event.directorLeft', { name: filing.name || '', date });
    default:
      return `${filing?.form || ''} — ${date}`;
  }
}

/**
 * Formats an issue into localized { title, detail, why, handling } using
 * structured data from rawFilings when available.
 */
export function formatStructuredIssue(issue, rawFilings = [], lang = 'en') {
  const title = issue?.title || '';
  const filings = Array.isArray(rawFilings) ? rawFilings : [];

  if (/Non-standard date format/i.test(title)) {
    const f = filings.find((r) => /^\d{2}\/\d{2}\/\d{4}$/.test(r?.filed || ''));
    return {
      title: t(lang, 'issue.nonStandardDate.title', { id: f?.id || 'S1081' }),
      detail: f
        ? t(lang, 'issue.nonStandardDate.detail', { id: f.id, date: f.filed })
        : issue.detail,
      why: t(lang, 'issue.nonStandardDate.why'),
      handling: t(lang, 'issue.nonStandardDate.handling'),
    };
  }

  if (/Duplicate filing ID/i.test(title)) {
    const f = filings.find((r) => r?.id && title.includes(r.id));
    return {
      title: t(lang, 'issue.duplicateId.title', { id: f?.id || 'S1081' }),
      detail: f
        ? t(lang, 'issue.duplicateId.detail', {
            id: f.id,
            form: f.form,
            fy: f.financial_year || getFyFromFiling(f),
          })
        : issue.detail,
      why: t(lang, 'issue.duplicateId.why'),
      handling: t(lang, 'issue.duplicateId.handling'),
    };
  }

  if (/Mixed monetary units/i.test(title)) {
    const units = [
      ...new Set(
        filings
          .filter((r) => r?.form === 'Accounts' && r?.unit)
          .map((r) => r.unit)
      ),
    ].join(', ');
    return {
      title: t(lang, 'issue.mixedUnits.title'),
      detail: units
        ? t(lang, 'issue.mixedUnits.detail', { units })
        : issue.detail,
      why: t(lang, 'issue.mixedUnits.why'),
      handling: t(lang, 'issue.mixedUnits.handling'),
    };
  }

  if (/Revised accounts/i.test(title)) {
    const fy = issue.year
      ? `${issue.year}-${String(issue.year + 1).slice(-2)}`
      : '2021-22';
    const pair = filings.filter(
      (r) => r?.form === 'Accounts' && r?.financial_year === fy
    );
    const first = pair[0];
    const latest = pair[pair.length - 1];
    return {
      title: t(lang, 'issue.revisedAccounts.title', { fy }),
      detail:
        first && latest
          ? t(lang, 'issue.revisedAccounts.detail', {
              firstId: first.id,
              firstDate: formatDateReadable(first.filed),
              latestId: latest.id,
              latestDate: formatDateReadable(latest.filed),
            })
          : issue.detail,
      why: t(lang, 'issue.revisedAccounts.why'),
      handling: t(lang, 'issue.revisedAccounts.handling', {
        latestId: latest?.id || 'S1171',
      }),
    };
  }

  if (/Missing accounts/i.test(title)) {
    const fy = issue.year
      ? `${issue.year}-${String(issue.year + 1).slice(-2)}`
      : '';
    return {
      title: t(lang, 'issue.missingAccounts.title', { fy }),
      detail: t(lang, 'issue.missingAccounts.detail', { fy }),
      why: t(lang, 'issue.missingAccounts.why'),
      handling: t(lang, 'issue.missingAccounts.handling'),
    };
  }

  if (/Loan repayment dated before/i.test(title)) {
    const reg = filings.find((r) => r?.form === 'Loan registered');
    const repaid = filings.find((r) => r?.form === 'Loan repaid');
    return {
      title: t(lang, 'issue.loanOrder.title'),
      detail:
        reg && repaid
          ? t(lang, 'issue.loanOrder.detail', {
              repaidId: repaid.id,
              repaidDate: formatDateReadable(repaid.filed),
              regId: reg.id,
              regDate: formatDateReadable(reg.filed),
            })
          : issue.detail,
      why: t(lang, 'issue.loanOrder.why'),
      handling: t(lang, 'issue.loanOrder.handling'),
    };
  }

  if (/Unusual revenue drop/i.test(title)) {
    const fy = issue.year
      ? `${issue.year}-${String(issue.year + 1).slice(-2)}`
      : '2023-24';
    const curr = filings.find(
      (r) => r?.form === 'Accounts' && r?.financial_year === fy
    );
    const prevFy = issue.year
      ? `${issue.year - 1}-${String(issue.year).slice(-2)}`
      : '2022-23';
    const prev = filings.find(
      (r) => r?.form === 'Accounts' && r?.financial_year === prevFy
    );
    const nextFy = issue.year
      ? `${issue.year + 1}-${String(issue.year + 2).slice(-2)}`
      : '2024-25';
    const next = filings.find(
      (r) => r?.form === 'Accounts' && r?.financial_year === nextFy
    );
    const sideEffect =
      next && curr
        ? t(lang, 'issue.unusualDrop.sideEffect', {
            nextFy,
            nextRev: toLakhs(next.revenue, next.unit),
          })
        : '';
    return {
      title: t(lang, 'issue.unusualDrop.title', { fy }),
      detail:
        curr && prev
          ? t(lang, 'issue.unusualDrop.detail', {
              id: curr.id,
              rev: curr.revenue,
              unit: curr.unit,
              prevRev: toLakhs(prev.revenue, prev.unit),
              prevFy,
              sideEffect,
            })
          : issue.detail,
      why: t(lang, 'issue.unusualDrop.why'),
      handling: t(lang, 'issue.unusualDrop.handling'),
    };
  }

  return {
    title,
    detail: issue?.detail || '',
    why: '',
    handling: issue?.handling || '',
  };
}

/**
 * Formats a contextual note into localized { title, detail }.
 */
export function formatStructuredNote(note, rawFilings = [], lang = 'en') {
  const filings = Array.isArray(rawFilings) ? rawFilings : [];
  if (/partial first year/i.test(note?.title || '')) {
    const accounts = filings.filter((r) => r?.form === 'Accounts');
    const inc = filings.find((r) => r?.form === 'Incorporation');
    const first = accounts[0];
    const second = accounts[1];
    if (first && second && inc) {
      return {
        title: t(lang, 'note.partialFirstYear.title', {
          fy: second.financial_year,
        }),
        detail: t(lang, 'note.partialFirstYear.detail', {
          fy: second.financial_year,
          rev: toLakhs(second.revenue, second.unit),
          firstFy: first.financial_year,
          firstRev: toLakhs(first.revenue, first.unit),
          incDate: formatDateReadable(inc.filed),
        }),
      };
    }
  }
  if (/Annual return coverage/i.test(note?.title || '')) {
    const yrs = filings
      .filter((r) => r?.form === 'Annual return' && r?.financial_year)
      .map((r) => r.financial_year)
      .join(', ');
    if (yrs) {
      return {
        title: t(lang, 'note.annualReturns.title'),
        detail: t(lang, 'note.annualReturns.detail', { years: yrs }),
      };
    }
  }
  return { title: note?.title || '', detail: note?.detail || '' };
}

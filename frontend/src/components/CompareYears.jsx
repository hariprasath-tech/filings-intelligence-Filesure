import { useState } from 'react';
import { t } from '../i18n';

function formatIndianAmount(valueInLakhs, unit = 'lakhs', lang = 'en') {
  if (
    valueInLakhs === null ||
    valueInLakhs === undefined ||
    !Number.isFinite(Number(valueInLakhs))
  ) {
    return t(lang, 'app.notAvailable');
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

function describeChange(entryA, entryB, field, label, lang = 'en') {
  const fyA = entryA.financialYear || String(entryA.year);
  const fyB = entryB.financialYear || String(entryB.year);

  if (entryA.unreliable || entryB.unreliable) {
    const bad = [
      entryA.unreliable ? fyA : null,
      entryB.unreliable ? fyB : null,
    ]
      .filter(Boolean)
      .join(' & ');
    return {
      isBlocked: true,
      text: t(lang, 'compare.blockedUnreliable', { label, years: bad }),
    };
  }

  const valA = entryA[field];
  const valB = entryB[field];
  if (valA === null || valA === undefined || valB === null || valB === undefined) {
    const missing = [
      valA === null || valA === undefined ? fyA : null,
      valB === null || valB === undefined ? fyB : null,
    ]
      .filter(Boolean)
      .join(' & ');
    return {
      isBlocked: true,
      text: t(lang, 'compare.blockedMissing', { label, years: missing }),
    };
  }

  const numA = Number(valA);
  const numB = Number(valB);
  const diff = numB - numA;
  const diffStr = formatIndianAmount(Math.abs(diff), entryB.unit || 'lakhs', lang);

  if (diff === 0) {
    return { isBlocked: false, text: t(lang, 'compare.same', { label, fyA, fyB }) };
  }
  if (numA === 0) {
    return {
      isBlocked: false,
      text: t(lang, diff > 0 ? 'compare.grew' : 'compare.fell', {
        label,
        diff: diffStr,
        pct: '—',
        fyA,
        fyB,
      }),
    };
  }

  const pct = ((diff / Math.abs(numA)) * 100).toFixed(1);
  return {
    isBlocked: false,
    text: t(lang, diff > 0 ? 'compare.grew' : 'compare.fell', {
      label,
      diff: diffStr,
      pct: `${diff > 0 ? '+' : ''}${pct}`,
      fyA,
      fyB,
    }),
  };
}

export default function CompareYears({ years = [], lang = 'en' }) {
  const sorted = [...(Array.isArray(years) ? years : [])]
    .filter((y) => y && y.year !== null && y.year !== undefined)
    .sort((a, b) => Number(a.year) - Number(b.year));

  const reliable = sorted.filter((y) => !y.unreliable && y.revenue !== null);
  const defaultA = reliable[0]?.year ?? sorted[0]?.year ?? '';
  const defaultB =
    reliable[reliable.length - 1]?.year ?? sorted[sorted.length - 1]?.year ?? '';

  const [yearA, setYearA] = useState(String(defaultA));
  const [yearB, setYearB] = useState(String(defaultB));

  if (sorted.length < 2) {
    return null;
  }

  const entryA = sorted.find((y) => String(y.year) === yearA) ?? sorted[0];
  const entryB =
    sorted.find((y) => String(y.year) === yearB) ?? sorted[sorted.length - 1];

  const revChange = describeChange(entryA, entryB, 'revenue', t(lang, 'chart.revenue'), lang);
  const profChange = describeChange(entryA, entryB, 'profit', t(lang, 'chart.profit'), lang);

  return (
    <div className="mt-8 border border-slate-200 bg-slate-50/70 p-5">
      <h3 className="text-base font-bold text-[#1B2838]">{t(lang, 'compare.heading')}</h3>
      <p className="mt-1 text-xs text-[#1B2838]/75">
        {t(lang, 'compare.subtitle')}
      </p>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="compare-year-a"
            className="block text-xs font-semibold uppercase tracking-wider text-[#1B2838]/80"
          >
            {t(lang, 'compare.from')}
          </label>
          <select
            id="compare-year-a"
            value={String(entryA.year)}
            onChange={(e) => setYearA(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-[#1B2838] tabular-nums"
          >
            {sorted.map((y) => (
              <option key={y.year} value={String(y.year)}>
                {y.financialYear || y.year}
                {y.unreliable ? ` (${t(lang, 'chart.unreliable')})` : y.revenue === null ? ` (${t(lang, 'chart.noAccounts')})` : ''}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-[#1B2838]/85 tabular-nums">
            {t(lang, 'chart.revenue')}: <span className="font-semibold">{formatIndianAmount(entryA.revenue, entryA.unit, lang)}</span>
            {' · '}
            {t(lang, 'chart.profit')}: <span className="font-semibold">{formatIndianAmount(entryA.profit, entryA.unit, lang)}</span>
          </p>
        </div>

        <div>
          <label
            htmlFor="compare-year-b"
            className="block text-xs font-semibold uppercase tracking-wider text-[#1B2838]/80"
          >
            {t(lang, 'compare.to')}
          </label>
          <select
            id="compare-year-b"
            value={String(entryB.year)}
            onChange={(e) => setYearB(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-[#1B2838] tabular-nums"
          >
            {sorted.map((y) => (
              <option key={y.year} value={String(y.year)}>
                {y.financialYear || y.year}
                {y.unreliable ? ` (${t(lang, 'chart.unreliable')})` : y.revenue === null ? ` (${t(lang, 'chart.noAccounts')})` : ''}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-[#1B2838]/85 tabular-nums">
            {t(lang, 'chart.revenue')}: <span className="font-semibold">{formatIndianAmount(entryB.revenue, entryB.unit, lang)}</span>
            {' · '}
            {t(lang, 'chart.profit')}: <span className="font-semibold">{formatIndianAmount(entryB.profit, entryB.unit, lang)}</span>
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-sm">
        <p style={{ color: revChange.isBlocked ? '#8A4B08' : '#1B2838' }}>
          {revChange.text}
        </p>
        <p style={{ color: profChange.isBlocked ? '#8A4B08' : '#1B2838' }}>
          {profChange.text}
        </p>
      </div>
    </div>
  );
}

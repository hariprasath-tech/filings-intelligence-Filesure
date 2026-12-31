import { useEffect, useState } from 'react';
import { t } from '../i18n';

function useCountUp(target, durationMs = 600) {
  const numericTarget =
    target !== null && target !== undefined && Number.isFinite(Number(target))
      ? Number(target)
      : null;

  const [displayValue, setDisplayValue] = useState(numericTarget);

  useEffect(() => {
    if (numericTarget === null) {
      setDisplayValue(null);
      return undefined;
    }

    const isTestMode =
      typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isPrinting =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('print').matches;

    if (
      isTestMode ||
      prefersReduced ||
      isPrinting ||
      typeof window === 'undefined' ||
      typeof window.requestAnimationFrame !== 'function'
    ) {
      setDisplayValue(numericTarget);
      return undefined;
    }

    let rafId;
    const start = performance.now();
    const decimals = (String(numericTarget).split('.')[1] || '').length;

    const tick = (now) => {
      const progress = Math.min((now - start) / durationMs, 1);
      const eased = 1 - (1 - progress) ** 3;
      const current = numericTarget * eased;
      setDisplayValue(
        progress < 1 ? Number(current.toFixed(decimals)) : numericTarget
      );
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [numericTarget, durationMs]);

  return displayValue;
}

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

function getComparisonNote(latest, previous, field, lang = 'en') {
  if (!latest) return t(lang, 'overview.noFiling');
  if (!previous) return t(lang, 'overview.firstYear');

  const prevLabel = previous.financialYear || String(previous.year);

  if (previous.unreliable) {
    return t(lang, 'overview.notComparedUnreliable', { fy: prevLabel });
  }

  if (
    latest[field] === null ||
    latest[field] === undefined ||
    previous[field] === null ||
    previous[field] === undefined
  ) {
    return t(lang, 'overview.notComparedMissing', { fy: prevLabel });
  }

  const curr = Number(latest[field]);
  const prev = Number(previous[field]);
  if (!Number.isFinite(curr) || !Number.isFinite(prev) || prev === 0) {
    return `${prevLabel}: ${formatIndianAmount(previous[field], previous.unit, lang)}`;
  }

  const pct = (((curr - prev) / Math.abs(prev)) * 100).toFixed(1);
  const direction = curr > prev ? 'up' : curr < prev ? 'down' : 'unchanged';
  if (direction === 'unchanged') {
    return t(lang, 'overview.unchangedVs', { fy: prevLabel });
  }
  return `${direction === 'up' ? '+' : ''}${pct}% · ${prevLabel}`;
}

export default function OverviewCards({ years = [], issues = [], lang = 'en' }) {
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
    : t(lang, 'app.notAvailable');

  const issueCount = Array.isArray(issues) ? issues.length : 0;
  const animatedRevenue = useCountUp(latestReliable?.revenue ?? null);
  const animatedProfit = useCountUp(latestReliable?.profit ?? null);
  const animatedIssues = useCountUp(issueCount);

  const isLoss =
    latestReliable?.profit !== null &&
    latestReliable?.profit !== undefined &&
    Number(latestReliable.profit) < 0;

  const healthLabel = !latestReliable
    ? t(lang, 'overview.healthNoAccounts')
    : latestReliable.profit === null
      ? t(lang, 'overview.healthNoProfit', { fy: reliableFy })
      : isLoss
        ? t(lang, 'overview.healthLoss', { fy: reliableFy })
        : t(lang, 'overview.healthProfit', { fy: reliableFy });

  const cards = [
    {
      title: t(lang, 'overview.revTitle', { fy: reliableFy }),
      value: formatIndianAmount(animatedRevenue, latestReliable?.unit, lang),
      note: getComparisonNote(latestReliable, previousYear, 'revenue', lang),
      isAmber: Boolean(previousYear?.unreliable),
      borderColor: '#5B2A66',
      iconBg: 'bg-[#5B2A66]/10 text-[#5B2A66]',
      icon: (
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
          <path d="M3 15h3V9H3v6zm5 0h3V5H8v10zm5 0h3v-4h-3v4z" />
        </svg>
      ),
    },
    {
      title: t(lang, isLoss ? 'overview.lossTitle' : 'overview.profitTitle', { fy: reliableFy }),
      value: formatIndianAmount(animatedProfit, latestReliable?.unit, lang),
      note: getComparisonNote(latestReliable, previousYear, 'profit', lang),
      isAmber: Boolean(previousYear?.unreliable),
      borderColor: '#0F766E',
      iconBg: 'bg-[#0F766E]/10 text-[#0F766E]',
      icon: (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 14l5-5 4 3 5-6" />
        </svg>
      ),
    },
    {
      title: t(lang, 'overview.problemsTitle', { fy: reliableFy }),
      value: String(animatedIssues ?? issueCount),
      note:
        issueCount === 0
          ? t(lang, 'overview.problemsZero')
          : issueCount === 1
            ? t(lang, 'overview.problemsOne')
            : t(lang, 'overview.problemsMany', { count: issueCount }),
      isAmber: issueCount > 0,
      borderColor: '#8A4B08',
      iconBg: 'bg-[#8A4B08]/10 text-[#8A4B08]',
      icon: (
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
          <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
        </svg>
      ),
    },
  ];

  return (
    <div className="mt-8 space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.title}
            style={{ borderTopColor: card.borderColor }}
            className="rounded-xl border border-t-4 border-slate-200 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B2838]/75 tabular-nums">
                {card.title}
              </p>
              <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${card.iconBg}`}>
                {card.icon}
              </span>
            </div>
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
          {t(lang, 'overview.healthPrefix')} {healthLabel}
        </p>
        <p className="mt-1 text-xs text-[#1B2838]/80 tabular-nums">
          {t(lang, 'overview.sourceYear', { fy: reliableFy })}
          {latestReliable?.source?.label
            ? ` · ${latestReliable.source.label}`
            : ''}
          {latestReliable?.source?.id ? ` (${latestReliable.source.id})` : ''}
        </p>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { t } from '../i18n';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const CHART_TYPES = [
  { id: 'bar', key: 'chart.bar' },
  { id: 'line', key: 'chart.line' },
  { id: 'area', key: 'chart.area' },
  { id: 'table', key: 'chart.table' },
];

const METRICS = [
  { id: 'both', key: 'chart.both' },
  { id: 'revenue', key: 'chart.revenue' },
  { id: 'profit', key: 'chart.profit' },
];

export function formatIndianAmount(valueInLakhs, unit = 'lakhs', lang = 'en') {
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

export function formatAxisTick(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return '';
  }
  const num = Number(value);
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  return `${sign}₹${new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(abs)}L`;
}

function toChartNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function CustomTooltip({ active, payload, label, metric = 'both', lang = 'en' }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const row = payload[0]?.payload;
  const isLoss = row?.profit !== null && row?.profit < 0;

  return (
    <div className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#1B2838] shadow-sm">
      <p className="font-semibold">
        {row?.financialYear || label}
        {row?.unreliable
          ? ` · ${t(lang, 'chart.unreliable')}`
          : row?.revenue === null && row?.profit === null
            ? ` · ${t(lang, 'chart.noAccounts')}`
            : ''}
      </p>
      <div className="mt-1.5 space-y-1 tabular-nums">
        {(metric === 'both' || metric === 'revenue') && (
          <p>
            {t(lang, 'chart.revenue')}:{' '}
            <span className="font-semibold">
              {formatIndianAmount(row?.revenue, row?.unit, lang)}
            </span>
          </p>
        )}
        {(metric === 'both' || metric === 'profit') && (
          <p>
            {isLoss ? t(lang, 'chart.loss') : t(lang, 'chart.profit')}:{' '}
            <span className="font-semibold">
              {formatIndianAmount(row?.profit, row?.unit, lang)}
            </span>
          </p>
        )}
      </div>
      {row?.source?.label && (
        <p className="mt-1.5 border-t border-slate-200 pt-1 text-[11px] text-[#1B2838]/70">
          {row.source.label}
        </p>
      )}
    </div>
  );
}

export default function FinancialChart({ years = [], lang = 'en' }) {
  const [chartType, setChartType] = useState('bar');
  const [metric, setMetric] = useState('both');

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const data = useMemo(
    () =>
      [...(Array.isArray(years) ? years : [])]
        .filter((item) => item && item.year !== null && item.year !== undefined)
        .sort((a, b) => Number(a.year) - Number(b.year))
        .map((item) => {
          const rev = toChartNumber(item.revenue);
          const prof = toChartNumber(item.profit);
          const isUnreliable = Boolean(item.unreliable);

          return {
            year: item.year,
            financialYear: item.financialYear || String(item.year),
            revenue: rev,
            profit: prof,
            // Connected series exclude unreliable years so Line/Area break at 2020-21 AND never connect 2023-24
            trendRevenue: isUnreliable ? null : rev,
            trendProfit: isUnreliable ? null : prof,
            // Separate disconnected markers for unreliable years
            unreliableRevenue: isUnreliable ? rev : null,
            unreliableProfit: isUnreliable ? prof : null,
            unit: item.unit || 'lakhs',
            originalRevenue: item.originalRevenue,
            originalProfit: item.originalProfit,
            originalUnit: item.originalUnit,
            unreliable: isUnreliable,
            isMissing: rev === null && prof === null,
            source: item.source || null,
          };
        }),
    [years]
  );

  // Compute tight Y-axis domain so we don't show more negative range than the data needs
  const yDomain = useMemo(() => {
    const vals = [];
    for (const d of data) {
      if ((metric === 'both' || metric === 'revenue') && d.revenue !== null) {
        vals.push(d.revenue);
      }
      if ((metric === 'both' || metric === 'profit') && d.profit !== null) {
        vals.push(d.profit);
      }
    }
    if (vals.length === 0) return [0, 'auto'];
    const minVal = Math.min(...vals, 0);
    const maxVal = Math.max(...vals, 0);
    const minBound = minVal < 0 ? Math.floor(minVal * 1.15) : 0;
    const maxBound = maxVal > 0 ? Math.ceil(maxVal * 1.08) : 0;
    return [minBound, maxBound];
  }, [data, metric]);

  const missingYears = data.filter((d) => d.isMissing).map((d) => d.financialYear);
  const unreliableYears = data.filter((d) => d.unreliable).map((d) => d.financialYear);

  const showRevenue = metric === 'both' || metric === 'revenue';
  const showProfit = metric === 'both' || metric === 'profit';

  const renderChart = () => {
    const commonProps = {
      data,
      margin: { top: 12, right: 12, left: 4, bottom: 4 },
    };

    const axes = (
      <>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
        <XAxis
          dataKey="financialYear"
          tickLine={false}
          axisLine={{ stroke: '#CBD5E1' }}
          tick={{ fontSize: 11, fill: '#1B2838' }}
        />
        <YAxis
          width={64}
          domain={yDomain}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 11, fill: '#1B2838' }}
          tickFormatter={formatAxisTick}
        />
        <ReferenceLine y={0} stroke="#1B2838" strokeWidth={1.25} />
        <Tooltip
          content={<CustomTooltip metric={metric} lang={lang} />}
          cursor={{ fill: 'rgba(91, 42, 102, 0.06)' }}
        />
        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
      </>
    );

    if (chartType === 'line') {
      return (
        <LineChart {...commonProps}>
          {axes}
          {showRevenue && (
            <Line
              type="monotone"
              dataKey="trendRevenue"
              name="Revenue (₹ lakh)"
              stroke="#A862B8"
              strokeWidth={2.5}
              connectNulls={false}
              dot={{ r: 4, fill: '#A862B8', strokeWidth: 0 }}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={650}
            />
          )}
          {showProfit && (
            <Line
              type="monotone"
              dataKey="trendProfit"
              name="Profit / Loss (₹ lakh)"
              stroke="#1B2838"
              strokeWidth={2.5}
              connectNulls={false}
              dot={{ r: 4, fill: '#1B2838', strokeWidth: 0 }}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={650}
            />
          )}
          {showRevenue && (
            <Line
              type="monotone"
              dataKey="unreliableRevenue"
              name="Unreliable (not connected)"
              stroke="none"
              connectNulls={false}
              dot={{ r: 6, fill: '#FFFFFF', stroke: '#8A4B08', strokeWidth: 2.5 }}
              isAnimationActive={false}
            />
          )}
          {showProfit && (
            <Line
              type="monotone"
              dataKey="unreliableProfit"
              name="Unreliable profit"
              legendType="none"
              stroke="none"
              connectNulls={false}
              dot={{ r: 5, fill: '#FFFFFF', stroke: '#8A4B08', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          )}
        </LineChart>
      );
    }

    if (chartType === 'area') {
      return (
        <AreaChart {...commonProps}>
          {axes}
          {showRevenue && (
            <Area
              type="monotone"
              dataKey="trendRevenue"
              name="Revenue (₹ lakh)"
              stroke="#A862B8"
              fill="#A862B8"
              fillOpacity={0.18}
              strokeWidth={2.5}
              connectNulls={false}
              dot={{ r: 4, fill: '#A862B8', strokeWidth: 0 }}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={650}
            />
          )}
          {showProfit && (
            <Area
              type="monotone"
              dataKey="trendProfit"
              name="Profit / Loss (₹ lakh)"
              stroke="#1B2838"
              fill="#1B2838"
              fillOpacity={0.12}
              strokeWidth={2.5}
              connectNulls={false}
              dot={{ r: 4, fill: '#1B2838', strokeWidth: 0 }}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={650}
            />
          )}
          {showRevenue && (
            <Area
              type="monotone"
              dataKey="unreliableRevenue"
              name="Unreliable (not connected)"
              stroke="none"
              fill="none"
              connectNulls={false}
              dot={{ r: 6, fill: '#FFFFFF', stroke: '#8A4B08', strokeWidth: 2.5 }}
              isAnimationActive={false}
            />
          )}
        </AreaChart>
      );
    }

    return (
      <BarChart {...commonProps}>
        {axes}
        {showRevenue && (
          <Bar
            dataKey="revenue"
            name="Revenue (₹ lakh)"
            fill="#A862B8"
            isAnimationActive={!prefersReducedMotion}
            animationDuration={650}
            maxBarSize={36}
          >
            {data.map((entry) => (
              <Cell
                key={`rev-${entry.year}`}
                fill={entry.unreliable ? '#8A4B08' : '#A862B8'}
              />
            ))}
          </Bar>
        )}
        {showProfit && (
          <Bar
            dataKey="profit"
            name="Profit / Loss (₹ lakh)"
            fill="#1B2838"
            isAnimationActive={!prefersReducedMotion}
            animationDuration={650}
            maxBarSize={36}
          >
            {data.map((entry) => (
              <Cell
                key={`prof-${entry.year}`}
                fill={
                  entry.unreliable
                    ? '#8A4B08'
                    : entry.profit !== null && entry.profit < 0
                      ? '#5B2A66'
                      : '#1B2838'
                }
              />
            ))}
          </Bar>
        )}
      </BarChart>
    );
  };

  return (
    <section aria-labelledby="financials-heading" className="pt-2">
      <div className="max-w-[70ch]">
        <h2
          id="financials-heading"
          className="text-xl font-bold tracking-tight text-[#1B2838] sm:text-2xl"
        >
          {t(lang, 'chart.heading')}
        </h2>
        <p className="mt-1 text-sm text-[#1B2838]/75">
          {t(lang, 'chart.subtitle')}
        </p>
      </div>

      {/* Controls: Chart type + Metric switches */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t(lang, 'chart.heading')}>
          {CHART_TYPES.map((ct) => {
            const active = chartType === ct.id;
            return (
              <button
                key={ct.id}
                type="button"
                onClick={() => setChartType(ct.id)}
                aria-pressed={active}
                className={`inline-flex min-h-[44px] items-center rounded-lg border px-3.5 text-xs font-semibold ${
                  active
                    ? 'border-[#5B2A66] bg-[#5B2A66] text-white'
                    : 'border-slate-300 bg-white text-[#1B2838] hover:bg-slate-50'
                }`}
              >
                {t(lang, ct.key)}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t(lang, 'chart.heading')}>
          {METRICS.map((m) => {
            const active = metric === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                aria-pressed={active}
                className={`inline-flex min-h-[44px] items-center rounded-lg border px-3.5 text-xs font-semibold ${
                  active
                    ? 'border-[#1B2838] bg-[#1B2838] text-white'
                    : 'border-slate-300 bg-white text-[#1B2838] hover:bg-slate-50'
                }`}
              >
                {t(lang, m.key)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Visible status labels for missing and unreliable years in every view */}
      {(missingYears.length > 0 || unreliableYears.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {missingYears.map((fy) => (
            <span
              key={`miss-${fy}`}
              className="inline-flex items-center rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 font-medium text-[#1B2838] tabular-nums"
            >
              {t(lang, 'chart.missingChip', { fy })}
            </span>
          ))}
          {unreliableYears.map((fy) => (
            <span
              key={`unrel-${fy}`}
              className="inline-flex items-center rounded-md border border-[#8A4B08]/35 bg-[#8A4B08]/10 px-2.5 py-1 font-semibold text-[#8A4B08] tabular-nums"
            >
              {t(lang, 'chart.unreliableChip', { fy })}
            </span>
          ))}
        </div>
      )}

      {data.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2838]/75">
          {t(lang, 'app.emptyMsg')}
        </p>
      ) : (
        <div className="mt-5 space-y-8">
          {chartType !== 'table' && (
            <div className="h-72 w-full rounded-xl border border-slate-200 bg-white p-3 sm:h-80 sm:p-5">
              <ResponsiveContainer width="100%" height="100%">
                {renderChart()}
              </ResponsiveContainer>
            </div>
          )}

          {/* Table: always shown when chartType === 'table', and always visible in Print */}
          <div
            className={`overflow-x-auto border-y border-slate-200 ${
              chartType === 'table' ? 'block' : 'hidden print:block'
            }`}
          >
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-[#1B2838]/75">
                  <th className="py-3 pr-4">{t(lang, 'chart.colFy')}</th>
                  {showRevenue && <th className="py-3 pr-4">{t(lang, 'chart.colRev')}</th>}
                  {showProfit && <th className="py-3 pr-4">{t(lang, 'chart.colProf')}</th>}
                  <th className="py-3 pr-4">{t(lang, 'chart.colNote')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                {data.map((row) => {
                  const isLoss = row.profit !== null && row.profit < 0;
                  return (
                    <tr key={row.year}>
                      <td className="py-3 pr-4 font-semibold text-[#1B2838]">
                        {row.financialYear}
                      </td>
                      {showRevenue && (
                        <td className="py-3 pr-4 text-[#1B2838]">
                          {formatIndianAmount(row.revenue, row.unit, lang)}
                        </td>
                      )}
                      {showProfit && (
                        <td className="py-3 pr-4 text-[#1B2838]">
                          {row.profit === null ? (
                            t(lang, 'app.notAvailable')
                          ) : (
                            <span>
                              {formatIndianAmount(row.profit, row.unit, lang)}
                              {isLoss ? ` (${t(lang, 'chart.loss')})` : ''}
                            </span>
                          )}
                        </td>
                      )}
                      <td className="py-3 pr-4 text-xs text-[#1B2838]/75">
                        {row.unreliable ? (
                          <span className="font-semibold text-[#8A4B08]">
                            {t(lang, 'chart.unreliable')}
                          </span>
                        ) : row.isMissing ? (
                          t(lang, 'chart.noAccounts')
                        ) : row.originalUnit &&
                          row.originalUnit.toLowerCase() !== 'lakhs' ? (
                          `${t(lang, 'problems.original', { val: `${row.originalRevenue} ${row.originalUnit}` })}`
                        ) : (
                          row.source?.label || t(lang, 'chart.verified')
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

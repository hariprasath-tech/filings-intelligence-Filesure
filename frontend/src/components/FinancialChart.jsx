import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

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

function formatAxisTick(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return '';
  }
  const num = Number(value);
  return `₹${new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(num)}L`;
}

function toChartNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const row = payload[0]?.payload;
  const isLoss = row?.profit !== null && row?.profit < 0;

  return (
    <div className="border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#1B2838] shadow-sm">
      <p className="font-semibold">
        {row?.financialYear || label}
        {row?.unreliable ? ' (Unreliable)' : ''}
      </p>
      <div className="mt-1.5 space-y-1 tabular-nums">
        <p>
          Revenue:{' '}
          <span className="font-semibold">
            {formatIndianAmount(row?.revenue, row?.unit)}
          </span>
        </p>
        <p>
          {isLoss ? 'Loss' : 'Profit'}:{' '}
          <span className="font-semibold">
            {formatIndianAmount(row?.profit, row?.unit)}
          </span>
        </p>
      </div>
      {row?.source?.label && (
        <p className="mt-1.5 border-t border-slate-200 pt-1 text-[11px] text-[#1B2838]/70">
          {row.source.label}
        </p>
      )}
    </div>
  );
}

export default function FinancialChart({ years = [] }) {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const data = [...(Array.isArray(years) ? years : [])]
    .filter((item) => item && item.year !== null && item.year !== undefined)
    .sort((a, b) => Number(a.year) - Number(b.year))
    .map((item) => ({
      year: item.year,
      financialYear: item.financialYear || String(item.year),
      revenue: toChartNumber(item.revenue),
      profit: toChartNumber(item.profit),
      unit: item.unit || 'lakhs',
      originalRevenue: item.originalRevenue,
      originalProfit: item.originalProfit,
      originalUnit: item.originalUnit,
      unreliable: Boolean(item.unreliable),
      source: item.source || null,
    }));

  return (
    <section aria-labelledby="financials-heading" className="border-t border-slate-200 pt-10">
      <div className="max-w-[70ch]">
        <h2
          id="financials-heading"
          className="text-xl font-bold tracking-tight text-[#1B2838] sm:text-2xl"
        >
          Revenue and profit by year
        </h2>
        <p className="mt-1 text-sm text-[#1B2838]/75">
          All chart bars are converted to ₹ lakh for one consistent scale. Losses
          appear below zero, and missing years are left blank (never 0).
        </p>
      </div>

      {data.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2838]/75">
          No yearly financial figures are available.
        </p>
      ) : (
        <div className="mt-6 space-y-8">
          <div className="h-72 w-full border border-slate-200 bg-white p-3 sm:h-80 sm:p-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="financialYear"
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tick={{ fontSize: 11, fill: '#1B2838' }}
                />
                <YAxis
                  width={56}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#1B2838' }}
                  tickFormatter={formatAxisTick}
                />
                <ReferenceLine y={0} stroke="#1B2838" strokeWidth={1.25} />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: 'rgba(91, 42, 102, 0.06)' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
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
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Matching annual-report table */}
          <div className="overflow-x-auto border-y border-slate-200">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-[#1B2838]/75">
                  <th className="py-3 pr-4">Financial year</th>
                  <th className="py-3 pr-4">Revenue</th>
                  <th className="py-3 pr-4">Profit / Loss</th>
                  <th className="py-3 pr-4">Note</th>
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
                      <td className="py-3 pr-4 text-[#1B2838]">
                        {formatIndianAmount(row.revenue, row.unit)}
                      </td>
                      <td className="py-3 pr-4 text-[#1B2838]">
                        {row.profit === null ? (
                          'Not available'
                        ) : (
                          <span>
                            {formatIndianAmount(row.profit, row.unit)}
                            {isLoss ? ' (Loss)' : ''}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#1B2838]/75">
                        {row.unreliable ? (
                          <span className="font-semibold text-[#8A4B08]">
                            Unreliable figure
                          </span>
                        ) : row.revenue === null ? (
                          'No accounts filed'
                        ) : row.originalUnit &&
                          row.originalUnit.toLowerCase() !== 'lakhs' ? (
                          `Original: ${row.originalRevenue} ${row.originalUnit}`
                        ) : (
                          row.source?.label || 'Verified'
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

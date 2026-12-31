import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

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

function formatCompactINR(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return '';
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value));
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

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg sm:text-sm">
      <p className="font-semibold text-slate-900">Year {label}</p>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
            Revenue
          </span>
          <span className="font-medium text-slate-900">
            {formatINR(row?.revenue)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-700" />
            Profit
          </span>
          <span
            className={`font-medium ${
              row?.profit !== null && row?.profit < 0
                ? 'text-amber-700'
                : 'text-slate-900'
            }`}
          >
            {formatINR(row?.profit)}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function FinancialChart({ years = [] }) {
  const data = [...(Array.isArray(years) ? years : [])]
    .filter((item) => item && item.year !== null && item.year !== undefined)
    .sort((a, b) => Number(a.year) - Number(b.year))
    .map((item) => ({
      year: String(item.year),
      revenue: toChartNumber(item.revenue),
      profit: toChartNumber(item.profit),
    }));

  const hasMissingValues = data.some(
    (d) => d.revenue === null || d.profit === null
  );

  return (
    <section aria-labelledby="financial-chart-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="financial-chart-heading"
          className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl"
        >
          Revenue &amp; Profit by Year
        </h2>
        {hasMissingValues && (
          <span className="text-xs text-slate-500">
            Gaps indicate undisclosed figures
          </span>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
        {data.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No yearly financial figures available to chart.
          </p>
        ) : (
          <div className="h-72 w-full sm:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 12, right: 8, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="year"
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tick={{ fontSize: 12, fill: '#475569' }}
                />
                <YAxis
                  width={56}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickFormatter={formatCompactINR}
                />
                <ReferenceLine y={0} stroke="#64748b" strokeWidth={1.25} />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                />
                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill="#4f46e5"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="profit"
                  name="Profit"
                  fill="#334155"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}

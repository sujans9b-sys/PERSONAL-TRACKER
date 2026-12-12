import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatCompactCurrency,
  formatCurrency,
  formatMonthLabel,
  type Category,
  type DashboardSummary,
} from '../../lib/finance';

interface SpendingChartsProps {
  summary: DashboardSummary | null;
  loading: boolean;
  selectedCategory: 'all' | Category;
  onSelectCategory: (category: 'all' | Category) => void;
  onAddTransaction: () => void;
}

type ChartMode = 'breakdown' | 'cashflow';

export function SpendingCharts({
  summary,
  loading,
  selectedCategory,
  onSelectCategory,
  onAddTransaction,
}: SpendingChartsProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('breakdown');

  if (loading || !summary) {
    return (
      <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-6">
        <div className="h-5 w-44 animate-pulse rounded bg-slate-200/80" />
        <div className="mt-6 flex h-64 items-center justify-center">
          <div className="h-44 w-44 animate-pulse rounded-full border-[18px] border-slate-100" />
        </div>
      </section>
    );
  }

  const breakdown = summary.categoryBreakdown;

  return (
    <section
      aria-label="Spending breakdown and cash flow charts"
      className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {chartMode === 'breakdown' ? 'Spending Breakdown' : '6-Month Cash Flow'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {chartMode === 'breakdown'
              ? `${formatMonthLabel(summary.month)} expenses by category`
              : 'Monthly income vs. expenses trend'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Chart view"
          className="inline-flex items-center rounded-lg bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={chartMode === 'breakdown'}
            onClick={() => setChartMode('breakdown')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              chartMode === 'breakdown'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Categories
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={chartMode === 'cashflow'}
            onClick={() => setChartMode('cashflow')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              chartMode === 'cashflow'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Cash Flow
          </button>
        </div>
      </div>

      {chartMode === 'breakdown' ? (
        breakdown.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              No expenses recorded for {formatMonthLabel(summary.month)}
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Log your first expense to see how spending is distributed across categories.
            </p>
            <button
              type="button"
              onClick={onAddTransaction}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              Add Transaction
            </button>
          </div>
        ) : (
          <div className="mt-5 flex flex-1 flex-col gap-5">
            <div className="relative h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="spent"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={104}
                    paddingAngle={2}
                    strokeWidth={0}
                    isAnimationActive={false}
                    onClick={(entry) => {
                      const clicked = entry.name as Category | undefined;
                      if (!clicked) return;
                      onSelectCategory(selectedCategory === clicked ? 'all' : clicked);
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {breakdown.map((entry) => (
                      <Cell
                        key={entry.category}
                        fill={entry.color}
                        opacity={
                          selectedCategory === 'all' || selectedCategory === entry.category
                            ? 1
                            : 0.3
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown) => [
                      formatCurrency(typeof value === 'number' ? value : Number(value) || 0),
                      'Spent',
                    ]}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '0.5rem',
                      fontSize: '0.75rem',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs text-slate-500">Total Spent</span>
                <span className="mt-0.5 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(summary.monthlyExpenses)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-slate-100 pt-4">
              {breakdown.map((item) => {
                const isSelected = selectedCategory === item.category;
                return (
                  <button
                    key={item.category}
                    type="button"
                    onClick={() =>
                      onSelectCategory(isSelected ? 'all' : item.category)
                    }
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                      isSelected
                        ? 'bg-slate-100 font-medium text-slate-900'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-xs"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.category}</span>
                      <span className="text-slate-400">
                        ({item.count})
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3 font-mono tabular-nums">
                      <span className="text-slate-500">
                        {item.percentage.toFixed(0)}%
                      </span>
                      <span className="font-medium text-slate-900">
                        {formatCurrency(item.spent)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )
      ) : (
        <div className="mt-5 flex flex-1 flex-col justify-between">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.monthlyTrend}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(val: number) => formatCompactCurrency(val)}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatCurrency(typeof value === 'number' ? value : Number(value) || 0),
                    name === 'income' ? 'Income' : 'Expenses',
                  ]}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '0.5rem',
                    fontSize: '0.75rem',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                  }}
                />
                <Bar
                  dataKey="income"
                  name="income"
                  fill="#16A34A"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="expenses"
                  name="expenses"
                  fill="#DC2626"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex items-center justify-center gap-6 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" aria-hidden="true" />
              Income
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" aria-hidden="true" />
              Expenses
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

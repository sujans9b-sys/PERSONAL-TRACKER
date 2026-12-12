import { ArrowDownRight, ArrowUpRight, PiggyBank, Wallet } from 'lucide-react';
import {
  formatCurrency,
  formatMonthLabel,
  type DashboardSummary,
} from '../../lib/finance';

interface SummaryCardsProps {
  summary: DashboardSummary | null;
  loading: boolean;
}

export function SummaryCards({ summary, loading }: SummaryCardsProps) {
  if (loading || !summary) {
    return (
      <section
        aria-label="Financial summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
            <div className="mt-3 h-8 w-36 animate-pulse rounded bg-slate-200/80" />
            <div className="mt-3 h-3.5 w-32 animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </section>
    );
  }

  const savingsRate =
    summary.monthlyIncome > 0
      ? Math.round((summary.monthlyNet / summary.monthlyIncome) * 100)
      : 0;

  const budgetRemaining = summary.totalBudgetLimit - summary.totalBudgetSpent;
  const budgetPercent =
    summary.totalBudgetLimit > 0
      ? Math.round((summary.totalBudgetSpent / summary.totalBudgetLimit) * 100)
      : 0;

  const monthLabel = formatMonthLabel(summary.month);

  return (
    <section
      aria-label="Financial summary"
      data-testid="summary-cards"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Total Balance */}
      <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-slate-500">Total Balance</h2>
          <Wallet className="h-4 w-4 text-slate-400" aria-hidden="true" />
        </div>
        <p
          data-testid="metric-total-balance"
          className={`mt-2.5 font-mono text-2xl font-semibold tracking-tight tabular-nums ${
            summary.totalBalance < 0 ? 'text-rose-700' : 'text-slate-900'
          }`}
        >
          {formatCurrency(summary.totalBalance)}
        </p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
          <span
            className={`font-mono font-medium tabular-nums ${
              summary.monthlyNet >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {summary.monthlyNet >= 0 ? '+' : ''}
            {formatCurrency(summary.monthlyNet)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">Net in {monthLabel}</span>
        </div>
      </article>

      {/* Monthly Income */}
      <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-slate-500">Monthly Income</h2>
          <ArrowUpRight className="h-4 w-4 text-emerald-600" aria-hidden="true" />
        </div>
        <p
          data-testid="metric-monthly-income"
          className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums"
        >
          +{formatCurrency(summary.monthlyIncome)}
        </p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
          <span>
            {summary.incomeCount}{' '}
            {summary.incomeCount === 1 ? 'deposit' : 'deposits'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {summary.monthlyIncome > 0
              ? `${savingsRate >= 0 ? savingsRate : 0}% retained`
              : 'No income logged'}
          </span>
        </div>
      </article>

      {/* Monthly Expenses */}
      <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-slate-500">Monthly Expenses</h2>
          <ArrowDownRight className="h-4 w-4 text-rose-600" aria-hidden="true" />
        </div>
        <p
          data-testid="metric-monthly-expenses"
          className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-rose-700 tabular-nums"
        >
          -{formatCurrency(summary.monthlyExpenses)}
        </p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
          <span>
            {summary.expenseCount}{' '}
            {summary.expenseCount === 1 ? 'expense' : 'expenses'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {summary.categoryBreakdown.length}{' '}
            {summary.categoryBreakdown.length === 1 ? 'category' : 'categories'}
          </span>
        </div>
      </article>

      {/* Monthly Budget */}
      <article className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-slate-500">Monthly Budget</h2>
          <PiggyBank className="h-4 w-4 text-slate-400" aria-hidden="true" />
        </div>
        <p
          data-testid="metric-budget-remaining"
          className={`mt-2.5 font-mono text-2xl font-semibold tracking-tight tabular-nums ${
            budgetRemaining < 0 ? 'text-rose-700' : 'text-slate-900'
          }`}
        >
          {summary.totalBudgetLimit > 0
            ? budgetRemaining >= 0
              ? formatCurrency(budgetRemaining)
              : `-${formatCurrency(Math.abs(budgetRemaining))}`
            : 'No limits'}
        </p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
          {summary.totalBudgetLimit > 0 ? (
            <>
              <span
                className={`font-mono font-medium tabular-nums ${
                  budgetPercent > 100
                    ? 'text-rose-700'
                    : budgetPercent >= 80
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                {budgetPercent}% used
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">
                of {formatCurrency(summary.totalBudgetLimit)} limit
              </span>
            </>
          ) : (
            <span>Set category limits to track remaining budget</span>
          )}
        </div>
      </article>
    </section>
  );
}

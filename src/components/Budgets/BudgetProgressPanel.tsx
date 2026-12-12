import { useState, type FormEvent } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import {
  formatCurrency,
  formatMonthLabel,
  parseStrictPositiveAmount,
  type BudgetProgressItem,
  type DashboardSummary,
  type ExpenseCategory,
} from '../../lib/finance';
import { CategoryBadge } from '../shared/CategoryBadge';

interface BudgetProgressPanelProps {
  summary: DashboardSummary | null;
  loading: boolean;
  expanded?: boolean;
  onSaveBudget: (category: ExpenseCategory, limit: number) => Promise<void>;
}

export function BudgetProgressPanel({
  summary,
  loading,
  expanded = false,
  onSaveBudget,
}: BudgetProgressPanelProps) {
  const [editingCategory, setEditingCategory] = useState<ExpenseCategory | null>(
    null
  );
  const [draftLimit, setDraftLimit] = useState('');
  const [draftError, setDraftError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (loading || !summary) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="h-5 w-48 animate-pulse rounded bg-slate-200/80" />
        <div className="mt-6 space-y-5">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="space-y-2">
              <div className="flex justify-between">
                <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-32 animate-pulse rounded bg-slate-100" />
              </div>
              <div className="h-2 w-full animate-pulse rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  const startEditing = (item: BudgetProgressItem) => {
    setEditingCategory(item.category);
    setDraftLimit(item.limit > 0 ? String(item.limit) : '');
    setDraftError(null);
  };

  const cancelEditing = () => {
    setEditingCategory(null);
    setDraftLimit('');
    setDraftError(null);
  };

  const handleSubmit = async (e: FormEvent, category: ExpenseCategory) => {
    e.preventDefault();
    const raw = draftLimit.trim() === '' ? '0' : draftLimit.trim();
    const parsed = parseStrictPositiveAmount(raw, { allowZero: true });
    if (parsed.value === null) {
      setDraftError(parsed.error || 'Enter a valid non-negative number.');
      return;
    }

    setSaving(true);
    setDraftError(null);
    try {
      await onSaveBudget(category, parsed.value);
      setEditingCategory(null);
      setDraftLimit('');
    } catch (err) {
      setDraftError(
        err instanceof Error ? err.message : 'Unable to save budget limit.'
      );
    } finally {
      setSaving(false);
    }
  };

  // In Overview mode, show budgeted or spent categories first; in expanded Budgets tab show all categories
  const visibleItems = expanded
    ? summary.budgetProgress
    : summary.budgetProgress.filter((item) => item.limit > 0 || item.spent > 0);

  const itemsToRender =
    visibleItems.length > 0 ? visibleItems : summary.budgetProgress.slice(0, 6);

  const exceededCount = summary.budgetProgress.filter(
    (item) => item.status === 'exceeded'
  ).length;

  return (
    <section
      aria-label="Monthly category budgets"
      data-testid="budget-progress-panel"
      className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Monthly Category Budgets
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {formatMonthLabel(summary.month)} spending vs. monthly limits
            {exceededCount > 0
              ? ` · ${exceededCount} ${exceededCount === 1 ? 'category' : 'categories'} over limit`
              : ''}
          </p>
        </div>
        <div className="text-right font-mono text-xs tabular-nums">
          <span className="font-semibold text-slate-900">
            {formatCurrency(summary.totalBudgetSpent)}
          </span>
          <span className="text-slate-400"> / </span>
          <span className="text-slate-600">
            {formatCurrency(summary.totalBudgetLimit)}
          </span>
        </div>
      </div>

      <div
        className={`mt-5 ${
          expanded
            ? 'grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2'
            : 'flex flex-1 flex-col justify-between gap-4'
        }`}
      >
        {itemsToRender.map((item) => {
          const isEditing = editingCategory === item.category;
          const barWidth =
            item.limit > 0 ? Math.min(100, Math.max(0, item.percentUsed)) : 0;

          const isExactLimit = item.limit > 0 && item.remaining === 0;

          const barColorClass =
            item.status === 'exceeded'
              ? 'bg-rose-600'
              : isExactLimit
                ? 'bg-slate-700'
                : item.status === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-emerald-600';

          const statusText =
            item.status === 'exceeded'
              ? `${formatCurrency(Math.abs(item.remaining))} over`
              : isExactLimit
                ? 'Limit reached'
                : item.status === 'warning'
                  ? `${formatCurrency(item.remaining)} left · Approaching`
                  : item.limit > 0
                    ? `${formatCurrency(item.remaining)} left`
                    : 'No limit set';

          const statusColorClass =
            item.status === 'exceeded'
              ? 'text-rose-700 font-medium'
              : isExactLimit
                ? 'text-slate-700 font-medium'
                : item.status === 'warning'
                  ? 'text-amber-700 font-medium'
                  : 'text-slate-500';

          return (
            <div
              key={item.category}
              data-testid={`budget-row-${item.category.toLowerCase()}`}
              className="space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <CategoryBadge category={item.category} />
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startEditing(item)}
                      aria-label={`Edit ${item.category} monthly budget`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <form
                    onSubmit={(e) => handleSubmit(e, item.category)}
                    className="flex items-center gap-1.5"
                    noValidate
                  >
                    <label htmlFor={`budget-input-${item.category}`} className="sr-only">
                      {item.category} budget limit in USD
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 font-mono text-xs text-slate-400">
                        $
                      </span>
                      <input
                        id={`budget-input-${item.category}`}
                        type="text"
                        inputMode="decimal"
                        value={draftLimit}
                        onChange={(e) => {
                          setDraftLimit(e.target.value);
                          setDraftError(null);
                        }}
                        placeholder="0.00"
                        autoFocus
                        className="w-24 rounded-md border border-slate-300 bg-white py-1 pr-2 pl-5 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      aria-label={`Save ${item.category} budget`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={cancelEditing}
                      aria-label={`Cancel editing ${item.category} budget`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                    <span className="font-medium text-slate-900">
                      {formatCurrency(item.spent)}
                    </span>
                    <span className="text-slate-400">/</span>
                    <span className="text-slate-600">
                      {item.limit > 0 ? formatCurrency(item.limit) : '—'}
                    </span>
                  </div>
                )}
              </div>

              {isEditing && draftError && (
                <p role="alert" className="text-xs text-rose-700">
                  {draftError}
                </p>
              )}

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                {item.limit > 0 && (
                  <div
                    role="progressbar"
                    aria-label={`${item.category} budget usage`}
                    aria-valuenow={Math.round(item.percentUsed)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className={`h-full rounded-full transition-all duration-200 ${barColorClass}`}
                    style={{ width: `${barWidth}%` }}
                  />
                )}
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className={statusColorClass}>{statusText}</span>
                {item.limit > 0 && (
                  <span className="font-mono text-slate-500 tabular-nums">
                    {Math.round(item.percentUsed)}%
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

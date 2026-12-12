import { useState } from 'react';
import {
  Download,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  type Category,
  type Transaction,
  type TransactionFilters,
  type TransactionType,
} from '../../lib/finance';
import { CategoryBadge, TypeIndicator } from '../shared/CategoryBadge';

interface TransactionTableProps {
  transactions: Transaction[];
  loading: boolean;
  selectedMonth: string;
  filters: TransactionFilters;
  onFiltersChange: (next: TransactionFilters) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => Promise<void>;
  onExportCsv: () => Promise<void>;
  onAddTransaction: () => void;
  exporting: boolean;
}

export function TransactionTable({
  transactions,
  loading,
  selectedMonth,
  filters,
  onFiltersChange,
  onEdit,
  onDelete,
  onExportCsv,
  onAddTransaction,
  exporting,
}: TransactionTableProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    filters.startDate !== '' ||
    filters.endDate !== '';

  const isCustomDateRange = filters.startDate !== '' || filters.endDate !== '';

  const handleResetFilters = () => {
    onFiltersChange({
      search: '',
      type: 'all',
      category: 'all',
      startDate: '',
      endDate: '',
    });
  };

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredNet = transactions.reduce(
    (acc, tx) => (tx.type === 'income' ? acc + tx.amount : acc - tx.amount),
    0
  );

  return (
    <section
      aria-label="Transaction history"
      data-testid="transaction-table-section"
      className="rounded-xl border border-slate-200 bg-white"
    >
      {/* Header & Primary Controls */}
      <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Transactions
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isCustomDateRange
                ? 'Showing custom date range'
                : `Showing ${formatMonthLabel(selectedMonth)}`}
              <span aria-hidden="true"> · </span>
              <span>
                {transactions.length}{' '}
                {transactions.length === 1 ? 'entry' : 'entries'}
              </span>
              {transactions.length > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span
                    className={`font-mono font-medium tabular-nums ${
                      filteredNet >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    Net {filteredNet >= 0 ? '+' : ''}
                    {formatCurrency(filteredNet)}
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && transactions.length > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={onExportCsv}
              disabled={exporting || transactions.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {exporting ? 'Exporting...' : `Export CSV (${transactions.length})`}
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search */}
          <div className="relative md:col-span-3">
            <label htmlFor="tx-search" className="sr-only">
              Search transactions
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="tx-search"
              type="search"
              value={filters.search}
              onChange={(e) =>
                onFiltersChange({ ...filters, search: e.target.value })
              }
              placeholder="Search notes, category..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Type segmented filter */}
          <div
            role="group"
            aria-label="Filter by transaction type"
            className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 md:col-span-3"
          >
            {(['all', 'expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={filters.type === t}
                onClick={() =>
                  onFiltersChange({
                    ...filters,
                    type: t as 'all' | TransactionType,
                  })
                }
                className={`rounded-md py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  filters.type === t
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'all' ? 'All' : t === 'expense' ? 'Expenses' : 'Income'}
              </button>
            ))}
          </div>

          {/* Category dropdown */}
          <div className="md:col-span-2">
            <label htmlFor="tx-filter-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="tx-filter-category"
              value={filters.category}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  category: e.target.value as 'all' | Category,
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 transition-colors focus:border-slate-900 focus:bg-white focus:outline-none"
            >
              <option value="all">All Categories</option>
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-2 md:col-span-4">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 focus-within:border-slate-900 focus-within:bg-white">
              <label
                htmlFor="tx-start-date"
                className="text-[11px] font-medium text-slate-400 shrink-0"
              >
                From
              </label>
              <input
                id="tx-start-date"
                type="date"
                value={filters.startDate}
                onChange={(e) =>
                  onFiltersChange({ ...filters, startDate: e.target.value })
                }
                aria-label="Start date"
                className="w-full min-w-0 bg-transparent py-2 font-mono text-xs text-slate-900 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 focus-within:border-slate-900 focus-within:bg-white">
              <label
                htmlFor="tx-end-date"
                className="text-[11px] font-medium text-slate-400 shrink-0"
              >
                To
              </label>
              <input
                id="tx-end-date"
                type="date"
                value={filters.endDate}
                onChange={(e) =>
                  onFiltersChange({ ...filters, endDate: e.target.value })
                }
                aria-label="End date"
                className="w-full min-w-0 bg-transparent py-2 font-mono text-xs text-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="divide-y divide-slate-100 px-6 py-2">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="flex items-center justify-between py-3.5">
              <div className="flex items-center gap-4">
                <div className="h-4 w-20 animate-pulse rounded bg-slate-100" />
                <div className="h-5 w-20 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-44 animate-pulse rounded bg-slate-100" />
              </div>
              <div className="h-4 w-20 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-800">
            {hasActiveFilters
              ? 'No transactions match your current filters'
              : `No transactions logged in ${formatMonthLabel(selectedMonth)}`}
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            {hasActiveFilters
              ? 'Try clearing or widening your search, category, or date range.'
              : 'Add your first income or expense entry to start tracking this month.'}
          </p>
          <div className="mt-4 flex items-center gap-2.5">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onAddTransaction}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800"
              >
                Add Transaction
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-500">
                  <th className="py-3 pr-4 pl-6 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Notes</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="py-3 pr-6 pl-4 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {transactions.map((tx) => {
                  const isConfirming = confirmDeleteId === tx.id;
                  const labelRef = tx.notes || `${tx.category} on ${tx.date}`;
                  return (
                    <tr
                      key={tx.id}
                      data-testid="transaction-row"
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3 pr-4 pl-6 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDisplayDate(tx.date)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <CategoryBadge category={tx.category} />
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-sm text-slate-800">
                        {tx.notes || (
                          <span className="text-slate-400">No notes</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <TypeIndicator type={tx.type} />
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono text-sm font-medium whitespace-nowrap tabular-nums ${
                          tx.type === 'income'
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3 pr-6 pl-4 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === tx.id}
                              onClick={() => handleConfirmDelete(tx.id)}
                              aria-label={`Confirm delete ${labelRef}`}
                              className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
                            >
                              {deletingId === tx.id ? 'Deleting...' : 'Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              aria-label={`Cancel deleting ${labelRef}`}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(tx)}
                              aria-label={`Edit ${labelRef}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-800"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
                              aria-label={`Delete ${labelRef}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (Zero Horizontal Scroll) */}
          <div className="divide-y divide-slate-100 md:hidden">
            {transactions.map((tx) => {
              const isConfirming = confirmDeleteId === tx.id;
              const labelRef = tx.notes || `${tx.category} on ${tx.date}`;
              return (
                <div
                  key={tx.id}
                  data-testid="transaction-mobile-row"
                  className="space-y-2.5 px-4 py-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {tx.notes || tx.category}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <CategoryBadge category={tx.category} />
                        <span className="font-mono tabular-nums">
                          {formatDisplayDate(tx.date)}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          tx.type === 'income'
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount)}
                      </p>
                      <div className="mt-0.5 flex justify-end">
                        <TypeIndicator type={tx.type} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === tx.id}
                          onClick={() => handleConfirmDelete(tx.id)}
                          className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-medium text-white"
                        >
                          {deletingId === tx.id ? 'Deleting...' : 'Confirm Delete'}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          aria-label={`Edit ${labelRef}`}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(tx.id)}
                          aria-label={`Delete ${labelRef}`}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  formatMonthLabel,
  shiftMonth,
  type Category,
  type DashboardSummary,
  type ExpenseCategory,
  type Transaction,
  type TransactionFilters,
  type TransactionInput,
} from './lib/finance';
import {
  buildExportCsvUrl,
  createTransaction,
  deleteTransaction,
  fetchSummary,
  fetchTransactions,
  updateTransaction,
  upsertBudget,
} from './lib/api';
import { SummaryCards } from './components/Dashboard/SummaryCards';
import { SpendingCharts } from './components/Dashboard/SpendingCharts';
import { BudgetProgressPanel } from './components/Budgets/BudgetProgressPanel';
import { TransactionTable } from './components/Transactions/TransactionTable';
import { TransactionModal } from './components/Transactions/TransactionModal';

type ActiveSection = 'overview' | 'budgets' | 'transactions';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function App() {
  const todayIso = getTodayIso();
  const initialMonth = todayIso.slice(0, 7);

  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [selectedMonth, setSelectedMonth] = useState<string>(initialMonth);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingSummary, setLoadingSummary] = useState<boolean>(true);
  const [loadingTx, setLoadingTx] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [exporting, setExporting] = useState<boolean>(false);

  const [filters, setFilters] = useState<TransactionFilters>({
    search: '',
    type: 'all',
    category: 'all',
    startDate: '',
    endDate: '',
  });

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const loadSummary = useCallback(async (month: string) => {
    setLoadingSummary(true);
    try {
      const data = await fetchSummary(month);
      setSummary(data);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to load dashboard summary.'
      );
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  const loadTransactions = useCallback(
    async (month: string, currentFilters: TransactionFilters) => {
      setLoadingTx(true);
      try {
        const hasCustomDateRange =
          currentFilters.startDate !== '' || currentFilters.endDate !== '';
        const list = await fetchTransactions({
          ...currentFilters,
          month: hasCustomDateRange ? undefined : month,
        });
        setTransactions(list);
        setErrorMessage(null);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to load transactions.'
        );
      } finally {
        setLoadingTx(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadSummary(selectedMonth);
  }, [selectedMonth, loadSummary]);

  useEffect(() => {
    void loadTransactions(selectedMonth, filters);
  }, [selectedMonth, filters, loadTransactions]);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      loadSummary(selectedMonth),
      loadTransactions(selectedMonth, filters),
    ]);
  }, [selectedMonth, filters, loadSummary, loadTransactions]);

  const handleOpenAdd = () => {
    setEditingTransaction(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (tx: Transaction) => {
    setEditingTransaction(tx);
    setModalOpen(true);
  };

  const handleSaveTransaction = async (
    input: TransactionInput,
    editingId?: string
  ) => {
    if (editingId) {
      await updateTransaction(editingId, input);
      showNotice('Transaction updated.');
    } else {
      const created = await createTransaction(input);
      // If user adds a transaction in another month, switch to that month so they see it immediately
      const createdMonth = created.date.slice(0, 7);
      if (createdMonth !== selectedMonth) {
        setSelectedMonth(createdMonth);
      }
      showNotice('Transaction added.');
    }
    await refreshAll();
  };

  const handleDeleteTransaction = async (id: string) => {
    await deleteTransaction(id);
    showNotice('Transaction deleted.');
    await refreshAll();
  };

  const handleSaveBudget = async (category: ExpenseCategory, limit: number) => {
    await upsertBudget(selectedMonth, category, limit);
    showNotice(
      limit > 0
        ? `${category} monthly budget updated.`
        : `${category} monthly budget limit cleared.`
    );
    await loadSummary(selectedMonth);
  };

  const handleSelectCategoryFromChart = (category: 'all' | Category) => {
    setFilters((prev) => ({
      ...prev,
      category,
      type: category === 'all' ? prev.type : 'expense',
    }));
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const hasCustomDateRange =
        filters.startDate !== '' || filters.endDate !== '';
      const url = buildExportCsvUrl({
        ...filters,
        month: hasCustomDateRange ? undefined : selectedMonth,
      });
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to export CSV.');
      }
      const csvText = await response.text();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `clearledger-transactions-${hasCustomDateRange ? 'filtered' : selectedMonth}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
      showNotice('CSV exported.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to export CSV.'
      );
    } finally {
      setExporting(false);
    }
  };

  const defaultModalDate =
    selectedMonth === initialMonth ? todayIso : `${selectedMonth}-01`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
          {/* Zone 1: Single-element wordmark */}
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('overview');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ClearLedger
          </a>

          {/* Zone 2: Clean single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium md:flex"
          >
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'budgets', label: 'Budgets' },
                { id: 'transactions', label: 'Transactions' },
              ] as const
            ).map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-4 text-sm transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-slate-900'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 bottom-0 left-0 h-0.5 bg-slate-900"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Transaction
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Mobile Section Switcher (in-flow, not sticky, keeps sticky header < 15%) */}
        <nav
          aria-label="Mobile section navigation"
          className="grid grid-cols-3 gap-1 rounded-lg bg-slate-200/70 p-1 md:hidden"
        >
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'budgets', label: 'Budgets' },
              { id: 'transactions', label: 'Transactions' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              aria-current={activeSection === item.id ? 'page' : undefined}
              className={`rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                activeSection === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Workspace Toolbar: Heading & Month Switcher */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
              {activeSection === 'overview'
                ? 'Personal Expense & Budget Overview'
                : activeSection === 'budgets'
                  ? 'Monthly Category Budgets'
                  : 'Transaction History'}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Track daily income and expenses, monitor category budgets, and export records.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
                aria-label="Previous month"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span
                data-testid="active-month-label"
                className="min-w-[132px] px-2 text-center text-xs font-semibold text-slate-900 whitespace-nowrap"
              >
                {formatMonthLabel(selectedMonth)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
                aria-label="Next month"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Inline Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => void refreshAll()}
              className="rounded-md bg-rose-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800 whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        )}

        {/* Transient Action Confirmation */}
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
          >
            {notice}
          </div>
        )}

        {/* Top Summary Card Row */}
        <SummaryCards summary={summary} loading={loadingSummary} />

        {/* Overview View: 2-Column Middle Section + Searchable Transaction Table */}
        {activeSection === 'overview' && (
          <>
            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <SpendingCharts
                  summary={summary}
                  loading={loadingSummary}
                  selectedCategory={filters.category}
                  onSelectCategory={handleSelectCategoryFromChart}
                  onAddTransaction={handleOpenAdd}
                />
              </div>
              <div className="lg:col-span-7">
                <BudgetProgressPanel
                  summary={summary}
                  loading={loadingSummary}
                  onSaveBudget={handleSaveBudget}
                />
              </div>
            </div>

            <TransactionTable
              transactions={transactions}
              loading={loadingTx}
              selectedMonth={selectedMonth}
              filters={filters}
              onFiltersChange={setFilters}
              onEdit={handleOpenEdit}
              onDelete={handleDeleteTransaction}
              onExportCsv={handleExportCsv}
              onAddTransaction={handleOpenAdd}
              exporting={exporting}
            />
          </>
        )}

        {/* Budgets Dedicated View */}
        {activeSection === 'budgets' && (
          <BudgetProgressPanel
            summary={summary}
            loading={loadingSummary}
            expanded
            onSaveBudget={handleSaveBudget}
          />
        )}

        {/* Transactions Dedicated View */}
        {activeSection === 'transactions' && (
          <TransactionTable
            transactions={transactions}
            loading={loadingTx}
            selectedMonth={selectedMonth}
            filters={filters}
            onFiltersChange={setFilters}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteTransaction}
            onExportCsv={handleExportCsv}
            onAddTransaction={handleOpenAdd}
            exporting={exporting}
          />
        )}
      </main>

      <footer className="mx-auto mt-8 max-w-7xl border-t border-slate-200 px-4 py-5 text-xs text-slate-500 sm:px-6 lg:px-8">
        ClearLedger · Local personal finance ledger
      </footer>

      <TransactionModal
        open={modalOpen}
        editingTransaction={editingTransaction}
        defaultDate={defaultModalDate}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveTransaction}
      />
    </div>
  );
}

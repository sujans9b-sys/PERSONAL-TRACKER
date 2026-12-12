export type TransactionType = 'income' | 'expense';

export const EXPENSE_CATEGORIES = [
  'Housing',
  'Groceries',
  'Dining',
  'Transport',
  'Utilities',
  'Healthcare',
  'Entertainment',
  'Shopping',
  'Other',
] as const;

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Investments',
  'Bonus',
  'Other Income',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type Category = ExpenseCategory | IncomeCategory;

export const ALL_CATEGORIES: readonly Category[] = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES,
];

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  category: Category;
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionInput {
  amount: number | string;
  type: TransactionType;
  category: string;
  date: string;
  notes?: string;
}

export interface BudgetLimit {
  month: string; // YYYY-MM
  category: ExpenseCategory;
  limit: number;
}

export interface TransactionFilters {
  search: string;
  type: 'all' | TransactionType;
  category: 'all' | Category;
  startDate: string;
  endDate: string;
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  spent: number;
  percentage: number;
  count: number;
  color: string;
}

export interface BudgetProgressItem {
  category: ExpenseCategory;
  limit: number;
  spent: number;
  remaining: number;
  percentUsed: number;
  status: 'healthy' | 'warning' | 'exceeded' | 'unbudgeted';
  color: string;
}

export interface MonthlyTrendPoint {
  month: string; // YYYY-MM
  label: string; // e.g. "Oct '26"
  income: number;
  expenses: number;
  net: number;
}

export interface DashboardSummary {
  month: string;
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyNet: number;
  incomeCount: number;
  expenseCount: number;
  totalBudgetLimit: number;
  totalBudgetSpent: number;
  categoryBreakdown: CategoryBreakdownItem[];
  budgetProgress: BudgetProgressItem[];
  monthlyTrend: MonthlyTrendPoint[];
}

export interface CategoryStyle {
  hex: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
}

export const CATEGORY_STYLES: Record<Category, CategoryStyle> = {
  Housing: {
    hex: '#334155',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-800',
    badgeBorder: 'border-slate-200',
  },
  Groceries: {
    hex: '#0D9488',
    badgeBg: 'bg-teal-50',
    badgeText: 'text-teal-800',
    badgeBorder: 'border-teal-200/80',
  },
  Dining: {
    hex: '#D97706',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-800',
    badgeBorder: 'border-amber-200/80',
  },
  Transport: {
    hex: '#2563EB',
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-800',
    badgeBorder: 'border-blue-200/80',
  },
  Utilities: {
    hex: '#0284C7',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-800',
    badgeBorder: 'border-sky-200/80',
  },
  Healthcare: {
    hex: '#E11D48',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-800',
    badgeBorder: 'border-rose-200/80',
  },
  Entertainment: {
    hex: '#7C3AED',
    badgeBg: 'bg-violet-50',
    badgeText: 'text-violet-800',
    badgeBorder: 'border-violet-200/80',
  },
  Shopping: {
    hex: '#C026D3',
    badgeBg: 'bg-fuchsia-50',
    badgeText: 'text-fuchsia-800',
    badgeBorder: 'border-fuchsia-200/80',
  },
  Other: {
    hex: '#64748B',
    badgeBg: 'bg-zinc-100',
    badgeText: 'text-zinc-700',
    badgeBorder: 'border-zinc-200',
  },
  Salary: {
    hex: '#16A34A',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800',
    badgeBorder: 'border-emerald-200/80',
  },
  Freelance: {
    hex: '#059669',
    badgeBg: 'bg-green-50',
    badgeText: 'text-green-800',
    badgeBorder: 'border-green-200/80',
  },
  Investments: {
    hex: '#0891B2',
    badgeBg: 'bg-cyan-50',
    badgeText: 'text-cyan-800',
    badgeBorder: 'border-cyan-200/80',
  },
  Bonus: {
    hex: '#15803D',
    badgeBg: 'bg-lime-50',
    badgeText: 'text-lime-800',
    badgeBorder: 'border-lime-200/80',
  },
  'Other Income': {
    hex: '#4D7C0F',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-700',
    badgeBorder: 'border-emerald-200/80',
  },
};

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return currencyFormatter.format(safe);
}

export function formatCompactCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return compactCurrencyFormatter.format(safe);
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function isValidMonth(month: string): boolean {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return false;
  }
  return true;
}

export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function formatMonthLabel(month: string): string {
  if (!isValidMonth(month)) return month;
  const [year, m] = month.split('-').map(Number);
  const dt = new Date(Date.UTC(year, m - 1, 1));
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function formatShortMonthLabel(month: string): string {
  if (!isValidMonth(month)) return month;
  const [year, m] = month.split('-').map(Number);
  const dt = new Date(Date.UTC(year, m - 1, 1));
  const mon = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    timeZone: 'UTC',
  }).format(dt);
  return `${mon} '${String(year).slice(-2)}`;
}

export function shiftMonth(month: string, delta: number): string {
  if (!isValidMonth(month)) return month;
  const [year, m] = month.split('-').map(Number);
  const dt = new Date(Date.UTC(year, m - 1 + delta, 1));
  const nextY = dt.getUTCFullYear();
  const nextM = String(dt.getUTCMonth() + 1).padStart(2, '0');
  return `${nextY}-${nextM}`;
}

export function formatDisplayDate(dateStr: string): string {
  if (!isValidIsoDate(dateStr)) return dateStr;
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function isExpenseCategory(cat: string): cat is ExpenseCategory {
  return (EXPENSE_CATEGORIES as readonly string[]).includes(cat);
}

export function isIncomeCategory(cat: string): cat is IncomeCategory {
  return (INCOME_CATEGORIES as readonly string[]).includes(cat);
}

export function getCategoriesForType(type: TransactionType): readonly Category[] {
  return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export interface ValidationResult<T> {
  valid: boolean;
  errors: Record<string, string>;
  data?: T;
}

export function parseStrictPositiveAmount(
  raw: number | string,
  options: { allowZero?: boolean; max?: number } = {}
): { value: number | null; error?: string } {
  const { allowZero = false, max = 1_000_000_000 } = options;

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { value: null, error: 'Amount is required.' };
    }
    if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
      return { value: null, error: 'Enter a valid numeric amount.' };
    }
    const decimalPart = trimmed.split('.')[1];
    if (decimalPart && decimalPart.length > 2) {
      return { value: null, error: 'Use at most 2 decimal places.' };
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      return { value: null, error: 'Enter a valid finite number.' };
    }
    if (allowZero ? parsed < 0 : parsed <= 0) {
      return {
        value: null,
        error: allowZero
          ? 'Amount cannot be negative.'
          : 'Amount must be greater than $0.00.',
      };
    }
    if (parsed > max) {
      return { value: null, error: 'Amount exceeds the maximum allowed limit.' };
    }
    return { value: roundCurrency(parsed) };
  }

  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return { value: null, error: 'Enter a valid numeric amount.' };
  }
  if (allowZero ? raw < 0 : raw <= 0) {
    return {
      value: null,
      error: allowZero
        ? 'Amount cannot be negative.'
        : 'Amount must be greater than $0.00.',
    };
  }
  if (raw > max) {
    return { value: null, error: 'Amount exceeds the maximum allowed limit.' };
  }
  const rounded = roundCurrency(raw);
  if (Math.abs(raw - rounded) > 1e-6) {
    return { value: null, error: 'Use at most 2 decimal places.' };
  }
  return { value: rounded };
}

export function validateTransactionInput(
  input: Partial<TransactionInput>
): ValidationResult<{
  amount: number;
  type: TransactionType;
  category: Category;
  date: string;
  notes: string;
}> {
  const errors: Record<string, string> = {};

  const type = input.type;
  if (type !== 'income' && type !== 'expense') {
    errors.type = 'Select either Expense or Income.';
  }

  const amountCheck = parseStrictPositiveAmount(
    input.amount !== undefined ? input.amount : '',
    { allowZero: false }
  );
  if (amountCheck.value === null) {
    errors.amount = amountCheck.error || 'Enter a valid positive amount.';
  }

  const category = typeof input.category === 'string' ? input.category.trim() : '';
  if (type === 'expense' && !isExpenseCategory(category)) {
    errors.category = 'Choose a valid expense category.';
  } else if (type === 'income' && !isIncomeCategory(category)) {
    errors.category = 'Choose a valid income category.';
  } else if (!category) {
    errors.category = 'Category is required.';
  }

  const date = typeof input.date === 'string' ? input.date.trim() : '';
  if (!isValidIsoDate(date)) {
    errors.date = 'Enter a valid date (YYYY-MM-DD).';
  }

  const rawNotes = typeof input.notes === 'string' ? input.notes.trim() : '';
  if (rawNotes.length > 240) {
    errors.notes = 'Notes must be 240 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    data: {
      amount: amountCheck.value!,
      type: type as TransactionType,
      category: category as Category,
      date,
      notes: rawNotes,
    },
  };
}

export function validateBudgetInput(input: {
  month?: string;
  category?: string;
  limit?: number | string;
}): ValidationResult<BudgetLimit> {
  const errors: Record<string, string> = {};

  const month = typeof input.month === 'string' ? input.month.trim() : '';
  if (!isValidMonth(month)) {
    errors.month = 'Select a valid month (YYYY-MM).';
  }

  const category = typeof input.category === 'string' ? input.category.trim() : '';
  if (!isExpenseCategory(category)) {
    errors.category = 'Select a valid expense category.';
  }

  const limitCheck = parseStrictPositiveAmount(
    input.limit !== undefined ? input.limit : '',
    { allowZero: true }
  );
  if (limitCheck.value === null) {
    errors.limit = limitCheck.error || 'Enter a valid non-negative budget limit.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    data: {
      month,
      category: category as ExpenseCategory,
      limit: limitCheck.value!,
    },
  };
}

export function filterTransactions(
  transactions: readonly Transaction[],
  filters: Partial<TransactionFilters>
): Transaction[] {
  const search = (filters.search ?? '').trim().toLowerCase();
  const type = filters.type ?? 'all';
  const category = filters.category ?? 'all';
  const startDate = (filters.startDate ?? '').trim();
  const endDate = (filters.endDate ?? '').trim();

  return transactions
    .filter((tx) => {
      if (type !== 'all' && tx.type !== type) return false;
      if (category !== 'all' && tx.category !== category) return false;
      if (startDate && isValidIsoDate(startDate) && tx.date < startDate) return false;
      if (endDate && isValidIsoDate(endDate) && tx.date > endDate) return false;
      if (search) {
        const haystack = `${tx.category} ${tx.notes} ${tx.date} ${tx.type} ${tx.amount.toFixed(2)}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    });
}

export function computeDashboardSummary(
  transactions: readonly Transaction[],
  budgetsForMonth: Partial<Record<ExpenseCategory, number>>,
  selectedMonth: string
): DashboardSummary {
  let totalBalance = 0;
  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  const expenseByCategory = new Map<ExpenseCategory, { spent: number; count: number }>();
  for (const cat of EXPENSE_CATEGORIES) {
    expenseByCategory.set(cat, { spent: 0, count: 0 });
  }

  const trendMonths = Array.from({ length: 6 }, (_, idx) =>
    shiftMonth(selectedMonth, idx - 5)
  );
  const trendMap = new Map<string, { income: number; expenses: number }>();
  for (const m of trendMonths) {
    trendMap.set(m, { income: 0, expenses: 0 });
  }

  for (const tx of transactions) {
    if (tx.type === 'income') {
      totalBalance += tx.amount;
    } else {
      totalBalance -= tx.amount;
    }

    const txMonth = tx.date.slice(0, 7);
    const trendEntry = trendMap.get(txMonth);
    if (trendEntry) {
      if (tx.type === 'income') {
        trendEntry.income += tx.amount;
      } else {
        trendEntry.expenses += tx.amount;
      }
    }

    if (txMonth === selectedMonth) {
      if (tx.type === 'income') {
        monthlyIncome += tx.amount;
        incomeCount += 1;
      } else {
        monthlyExpenses += tx.amount;
        expenseCount += 1;
        if (isExpenseCategory(tx.category)) {
          const entry = expenseByCategory.get(tx.category)!;
          entry.spent += tx.amount;
          entry.count += 1;
        }
      }
    }
  }

  totalBalance = roundCurrency(totalBalance);
  monthlyIncome = roundCurrency(monthlyIncome);
  monthlyExpenses = roundCurrency(monthlyExpenses);
  const monthlyNet = roundCurrency(monthlyIncome - monthlyExpenses);

  const categoryBreakdown: CategoryBreakdownItem[] = EXPENSE_CATEGORIES.map((cat) => {
    const entry = expenseByCategory.get(cat)!;
    const spent = roundCurrency(entry.spent);
    const percentage =
      monthlyExpenses > 0 ? roundCurrency((spent / monthlyExpenses) * 100) : 0;
    return {
      category: cat,
      spent,
      percentage,
      count: entry.count,
      color: CATEGORY_STYLES[cat].hex,
    };
  })
    .filter((item) => item.spent > 0)
    .sort((a, b) => b.spent - a.spent);

  let totalBudgetLimit = 0;
  let totalBudgetSpent = 0;

  const budgetProgress: BudgetProgressItem[] = EXPENSE_CATEGORIES.map((cat) => {
    const rawLimit = budgetsForMonth[cat] ?? 0;
    const limit = roundCurrency(Math.max(0, Number.isFinite(rawLimit) ? rawLimit : 0));
    const spent = roundCurrency(expenseByCategory.get(cat)!.spent);
    const remaining = roundCurrency(limit - spent);

    if (limit > 0) {
      totalBudgetLimit += limit;
      totalBudgetSpent += spent;
    }

    let percentUsed = 0;
    let status: BudgetProgressItem['status'] = 'unbudgeted';
    if (limit > 0) {
      percentUsed = roundCurrency((spent / limit) * 100);
      if (spent > limit) {
        status = 'exceeded';
      } else if (percentUsed >= 80) {
        status = 'warning';
      } else {
        status = 'healthy';
      }
    } else if (spent > 0) {
      status = 'unbudgeted';
    }

    return {
      category: cat,
      limit,
      spent,
      remaining,
      percentUsed,
      status,
      color: CATEGORY_STYLES[cat].hex,
    };
  });

  const monthlyTrend: MonthlyTrendPoint[] = trendMonths.map((m) => {
    const vals = trendMap.get(m)!;
    const income = roundCurrency(vals.income);
    const expenses = roundCurrency(vals.expenses);
    return {
      month: m,
      label: formatShortMonthLabel(m),
      income,
      expenses,
      net: roundCurrency(income - expenses),
    };
  });

  return {
    month: selectedMonth,
    totalBalance,
    monthlyIncome,
    monthlyExpenses,
    monthlyNet,
    incomeCount,
    expenseCount,
    totalBudgetLimit: roundCurrency(totalBudgetLimit),
    totalBudgetSpent: roundCurrency(totalBudgetSpent),
    categoryBreakdown,
    budgetProgress,
    monthlyTrend,
  };
}

function escapeCsvCell(value: string): string {
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function generateTransactionsCsv(transactions: readonly Transaction[]): string {
  const headers = ['Date', 'Type', 'Category', 'Amount (USD)', 'Signed Amount', 'Notes'];
  const rows = transactions.map((tx) => {
    const signed = tx.type === 'income' ? tx.amount.toFixed(2) : (-tx.amount).toFixed(2);
    return [
      escapeCsvCell(tx.date),
      escapeCsvCell(tx.type === 'income' ? 'Income' : 'Expense'),
      escapeCsvCell(tx.category),
      tx.amount.toFixed(2),
      signed,
      escapeCsvCell(tx.notes),
    ].join(',');
  });
  return [headers.join(','), ...rows].join('\r\n');
}

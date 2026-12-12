import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  ExpenseCategory,
  Transaction,
} from '../src/lib/finance.ts';
import { EXPENSE_CATEGORIES, isExpenseCategory, roundCurrency } from '../src/lib/finance.ts';

export interface LedgerData {
  version: number;
  transactions: Transaction[];
  // Keyed by YYYY-MM -> { [ExpenseCategory]: number }
  budgets: Record<string, Partial<Record<ExpenseCategory, number>>>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'ledger.json');

export const DEFAULT_MONTHLY_BUDGETS: Partial<Record<ExpenseCategory, number>> = {
  Housing: 1850,
  Groceries: 550,
  Dining: 300,
  Transport: 220,
  Utilities: 240,
  Healthcare: 180,
  Entertainment: 160,
  Shopping: 250,
};

function createSeedData(): LedgerData {
  const seedTransactions: Transaction[] = [
    // December 2026 (current month)
    {
      id: 'tx-2026-12-01',
      amount: 5400,
      type: 'income',
      category: 'Salary',
      date: '2026-12-01',
      notes: 'Monthly payroll deposit',
      createdAt: '2026-12-01T08:30:00.000Z',
      updatedAt: '2026-12-01T08:30:00.000Z',
    },
    {
      id: 'tx-2026-12-02',
      amount: 1850,
      type: 'expense',
      category: 'Housing',
      date: '2026-12-01',
      notes: 'Apartment rent — Unit 4B',
      createdAt: '2026-12-01T09:15:00.000Z',
      updatedAt: '2026-12-01T09:15:00.000Z',
    },
    {
      id: 'tx-2026-12-03',
      amount: 164.8,
      type: 'expense',
      category: 'Groceries',
      date: '2026-12-02',
      notes: 'Whole Foods weekly groceries',
      createdAt: '2026-12-02T17:45:00.000Z',
      updatedAt: '2026-12-02T17:45:00.000Z',
    },
    {
      id: 'tx-2026-12-04',
      amount: 138.4,
      type: 'expense',
      category: 'Utilities',
      date: '2026-12-03',
      notes: 'Electric & fiber internet bill',
      createdAt: '2026-12-03T11:20:00.000Z',
      updatedAt: '2026-12-03T11:20:00.000Z',
    },
    {
      id: 'tx-2026-12-05',
      amount: 92.5,
      type: 'expense',
      category: 'Dining',
      date: '2026-12-04',
      notes: 'Friday dinner at Osteria Verde',
      createdAt: '2026-12-04T21:10:00.000Z',
      updatedAt: '2026-12-04T21:10:00.000Z',
    },
    {
      id: 'tx-2026-12-06',
      amount: 78.0,
      type: 'expense',
      category: 'Transport',
      date: '2026-12-05',
      notes: 'Monthly transit pass reload',
      createdAt: '2026-12-05T08:05:00.000Z',
      updatedAt: '2026-12-05T08:05:00.000Z',
    },
    {
      id: 'tx-2026-12-07',
      amount: 850.0,
      type: 'income',
      category: 'Freelance',
      date: '2026-12-06',
      notes: 'Product design consultation',
      createdAt: '2026-12-06T16:00:00.000Z',
      updatedAt: '2026-12-06T16:00:00.000Z',
    },
    {
      id: 'tx-2026-12-08',
      amount: 148.25,
      type: 'expense',
      category: 'Groceries',
      date: '2026-12-07',
      notes: 'Trader Joes pantry & produce',
      createdAt: '2026-12-07T18:30:00.000Z',
      updatedAt: '2026-12-07T18:30:00.000Z',
    },
    {
      id: 'tx-2026-12-09',
      amount: 118.0,
      type: 'expense',
      category: 'Dining',
      date: '2026-12-08',
      notes: 'Team lunch & espresso bar',
      createdAt: '2026-12-08T13:40:00.000Z',
      updatedAt: '2026-12-08T13:40:00.000Z',
    },
    {
      id: 'tx-2026-12-10',
      amount: 64.99,
      type: 'expense',
      category: 'Entertainment',
      date: '2026-12-08',
      notes: 'Symphony concert tickets',
      createdAt: '2026-12-08T19:15:00.000Z',
      updatedAt: '2026-12-08T19:15:00.000Z',
    },
    {
      id: 'tx-2026-12-11',
      amount: 152.35,
      type: 'expense',
      category: 'Groceries',
      date: '2026-12-09',
      notes: 'Farmers market & specialty coffee',
      createdAt: '2026-12-09T10:50:00.000Z',
      updatedAt: '2026-12-09T10:50:00.000Z',
    },
    {
      id: 'tx-2026-12-12',
      amount: 124.5,
      type: 'expense',
      category: 'Dining',
      date: '2026-12-10',
      notes: 'Birthday dinner with family',
      createdAt: '2026-12-10T20:45:00.000Z',
      updatedAt: '2026-12-10T20:45:00.000Z',
    },
    {
      id: 'tx-2026-12-13',
      amount: 45.0,
      type: 'expense',
      category: 'Healthcare',
      date: '2026-12-10',
      notes: 'Dental cleaning copay',
      createdAt: '2026-12-10T15:00:00.000Z',
      updatedAt: '2026-12-10T15:00:00.000Z',
    },
    {
      id: 'tx-2026-12-14',
      amount: 136.0,
      type: 'expense',
      category: 'Shopping',
      date: '2026-12-11',
      notes: 'Winter wool coat & gloves',
      createdAt: '2026-12-11T12:15:00.000Z',
      updatedAt: '2026-12-11T12:15:00.000Z',
    },

    // November 2026
    {
      id: 'tx-2026-11-01',
      amount: 5400,
      type: 'income',
      category: 'Salary',
      date: '2026-11-01',
      notes: 'Monthly payroll deposit',
      createdAt: '2026-11-01T08:30:00.000Z',
      updatedAt: '2026-11-01T08:30:00.000Z',
    },
    {
      id: 'tx-2026-11-02',
      amount: 1850,
      type: 'expense',
      category: 'Housing',
      date: '2026-11-01',
      notes: 'Apartment rent — Unit 4B',
      createdAt: '2026-11-01T09:10:00.000Z',
      updatedAt: '2026-11-01T09:10:00.000Z',
    },
    {
      id: 'tx-2026-11-03',
      amount: 492.4,
      type: 'expense',
      category: 'Groceries',
      date: '2026-11-11',
      notes: 'Monthly grocery runs & Thanksgiving prep',
      createdAt: '2026-11-11T17:00:00.000Z',
      updatedAt: '2026-11-11T17:00:00.000Z',
    },
    {
      id: 'tx-2026-11-04',
      amount: 245.0,
      type: 'expense',
      category: 'Dining',
      date: '2026-11-16',
      notes: 'Restaurants and coffee shops',
      createdAt: '2026-11-16T19:30:00.000Z',
      updatedAt: '2026-11-16T19:30:00.000Z',
    },
    {
      id: 'tx-2026-11-05',
      amount: 196.2,
      type: 'expense',
      category: 'Utilities',
      date: '2026-11-18',
      notes: 'Gas, electric & internet',
      createdAt: '2026-11-18T10:00:00.000Z',
      updatedAt: '2026-11-18T10:00:00.000Z',
    },
    {
      id: 'tx-2026-11-06',
      amount: 162.5,
      type: 'expense',
      category: 'Transport',
      date: '2026-11-22',
      notes: 'Train tickets & rideshares',
      createdAt: '2026-11-22T14:20:00.000Z',
      updatedAt: '2026-11-22T14:20:00.000Z',
    },
    {
      id: 'tx-2026-11-07',
      amount: 320.0,
      type: 'income',
      category: 'Investments',
      date: '2026-11-25',
      notes: 'Quarterly index ETF dividend',
      createdAt: '2026-11-25T15:00:00.000Z',
      updatedAt: '2026-11-25T15:00:00.000Z',
    },

    // October 2026
    {
      id: 'tx-2026-10-01',
      amount: 5400,
      type: 'income',
      category: 'Salary',
      date: '2026-10-01',
      notes: 'Monthly payroll deposit',
      createdAt: '2026-10-01T08:30:00.000Z',
      updatedAt: '2026-10-01T08:30:00.000Z',
    },
    {
      id: 'tx-2026-10-02',
      amount: 1850,
      type: 'expense',
      category: 'Housing',
      date: '2026-10-01',
      notes: 'Apartment rent — Unit 4B',
      createdAt: '2026-10-01T09:10:00.000Z',
      updatedAt: '2026-10-01T09:10:00.000Z',
    },
    {
      id: 'tx-2026-10-03',
      amount: 468.9,
      type: 'expense',
      category: 'Groceries',
      date: '2026-10-14',
      notes: 'Groceries & household staples',
      createdAt: '2026-10-14T18:10:00.000Z',
      updatedAt: '2026-10-14T18:10:00.000Z',
    },
    {
      id: 'tx-2026-10-04',
      amount: 215.0,
      type: 'expense',
      category: 'Utilities',
      date: '2026-10-18',
      notes: 'Utility bundle',
      createdAt: '2026-10-18T11:00:00.000Z',
      updatedAt: '2026-10-18T11:00:00.000Z',
    },
    {
      id: 'tx-2026-10-05',
      amount: 274.5,
      type: 'expense',
      category: 'Dining',
      date: '2026-10-21',
      notes: 'Autumn bistro dinners',
      createdAt: '2026-10-21T20:15:00.000Z',
      updatedAt: '2026-10-21T20:15:00.000Z',
    },
    {
      id: 'tx-2026-10-06',
      amount: 290.0,
      type: 'expense',
      category: 'Shopping',
      date: '2026-10-26',
      notes: 'Desk lamp & ergonomic keyboard',
      createdAt: '2026-10-26T16:40:00.000Z',
      updatedAt: '2026-10-26T16:40:00.000Z',
    },

    // September 2026
    {
      id: 'tx-2026-09-01',
      amount: 5250,
      type: 'income',
      category: 'Salary',
      date: '2026-09-01',
      notes: 'Monthly payroll deposit',
      createdAt: '2026-09-01T08:30:00.000Z',
      updatedAt: '2026-09-01T08:30:00.000Z',
    },
    {
      id: 'tx-2026-09-02',
      amount: 1850,
      type: 'expense',
      category: 'Housing',
      date: '2026-09-01',
      notes: 'Apartment rent — Unit 4B',
      createdAt: '2026-09-01T09:10:00.000Z',
      updatedAt: '2026-09-01T09:10:00.000Z',
    },
    {
      id: 'tx-2026-09-03',
      amount: 512.0,
      type: 'expense',
      category: 'Groceries',
      date: '2026-09-15',
      notes: 'September grocery shopping',
      createdAt: '2026-09-15T18:00:00.000Z',
      updatedAt: '2026-09-15T18:00:00.000Z',
    },
    {
      id: 'tx-2026-09-04',
      amount: 260.0,
      type: 'expense',
      category: 'Dining',
      date: '2026-09-20',
      notes: 'Dining out with friends',
      createdAt: '2026-09-20T20:00:00.000Z',
      updatedAt: '2026-09-20T20:00:00.000Z',
    },
  ];

  return {
    version: 1,
    transactions: seedTransactions,
    budgets: {
      '2026-12': { ...DEFAULT_MONTHLY_BUDGETS },
      '2026-11': { ...DEFAULT_MONTHLY_BUDGETS },
      '2026-10': { ...DEFAULT_MONTHLY_BUDGETS },
    },
  };
}

let writeQueue: Promise<void> = Promise.resolve();

async function atomicWrite(data: LedgerData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = path.resolve(
    DATA_DIR,
    `ledger.${crypto.randomBytes(6).toString('hex')}.tmp`
  );
  // Ensure strict confinement inside DATA_DIR
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  await fs.writeFile(tempFile, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempFile, DATA_FILE);
}

export async function readLedger(): Promise<LedgerData> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LedgerData>;
    if (
      !parsed ||
      !Array.isArray(parsed.transactions) ||
      typeof parsed.budgets !== 'object' ||
      parsed.budgets === null
    ) {
      throw new Error('Malformed ledger file');
    }
    return {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      transactions: parsed.transactions,
      budgets: parsed.budgets,
    };
  } catch {
    const seeded = createSeedData();
    await atomicWrite(seeded);
    return seeded;
  }
}

export async function mutateLedger<T>(
  mutator: (data: LedgerData) => T | Promise<T>
): Promise<T> {
  let result!: T;
  const operation = writeQueue.then(async () => {
    const data = await readLedger();
    result = await mutator(data);
    await atomicWrite(data);
  });
  writeQueue = operation.catch(() => {
    // Keep queue alive if an individual mutation fails
  });
  await operation;
  return result;
}

export function getBudgetsForMonth(
  data: LedgerData,
  month: string
): Partial<Record<ExpenseCategory, number>> {
  const stored = data.budgets[month];
  if (stored && Object.keys(stored).length > 0) {
    const clean: Partial<Record<ExpenseCategory, number>> = {};
    for (const cat of EXPENSE_CATEGORIES) {
      const val = stored[cat];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        clean[cat] = roundCurrency(val);
      }
    }
    return clean;
  }
  // Fall back to default template limits for unconfigured months so progress bars remain useful
  return { ...DEFAULT_MONTHLY_BUDGETS };
}

export function upsertBudgetInData(
  data: LedgerData,
  month: string,
  category: ExpenseCategory,
  limit: number
): Partial<Record<ExpenseCategory, number>> {
  if (!isExpenseCategory(category)) {
    throw new Error('Invalid expense category');
  }
  const current = getBudgetsForMonth(data, month);
  const next: Partial<Record<ExpenseCategory, number>> = { ...current };
  if (limit === 0) {
    delete next[category];
  } else {
    next[category] = roundCurrency(limit);
  }
  data.budgets[month] = next;
  return next;
}

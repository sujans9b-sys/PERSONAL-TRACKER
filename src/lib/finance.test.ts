import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardSummary,
  filterTransactions,
  formatCurrency,
  generateTransactionsCsv,
  shiftMonth,
  validateBudgetInput,
  validateTransactionInput,
  type Transaction,
} from './finance';

const sampleTransactions: Transaction[] = [
  {
    id: 't1',
    amount: 4500,
    type: 'income',
    category: 'Salary',
    date: '2026-12-01',
    notes: 'Monthly payroll',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 't2',
    amount: 1650,
    type: 'expense',
    category: 'Housing',
    date: '2026-12-02',
    notes: 'December apartment rent',
    createdAt: '2026-12-02T09:00:00.000Z',
    updatedAt: '2026-12-02T09:00:00.000Z',
  },
  {
    id: 't3',
    amount: 420.5,
    type: 'expense',
    category: 'Groceries',
    date: '2026-12-05',
    notes: 'Trader Joes & farmers market',
    createdAt: '2026-12-05T14:00:00.000Z',
    updatedAt: '2026-12-05T14:00:00.000Z',
  },
  {
    id: 't4',
    amount: 340,
    type: 'expense',
    category: 'Dining',
    date: '2026-12-08',
    notes: 'Team dinner, anniversary',
    createdAt: '2026-12-08T20:00:00.000Z',
    updatedAt: '2026-12-08T20:00:00.000Z',
  },
  {
    id: 't5',
    amount: 2000,
    type: 'income',
    category: 'Salary',
    date: '2026-11-15',
    notes: 'Previous month bonus',
    createdAt: '2026-11-15T10:00:00.000Z',
    updatedAt: '2026-11-15T10:00:00.000Z',
  },
];

test('formatCurrency formats values consistently via Intl.NumberFormat', () => {
  assert.equal(formatCurrency(1234.5), '$1,234.50');
  assert.equal(formatCurrency(0), '$0.00');
  assert.equal(formatCurrency(-42.1), '-$42.10');
  assert.equal(formatCurrency(Number.NaN), '$0.00');
});

test('validateTransactionInput rejects negative, zero, NaN, and malformed inputs', () => {
  assert.equal(
    validateTransactionInput({
      amount: '-25',
      type: 'expense',
      category: 'Dining',
      date: '2026-12-10',
    }).valid,
    false
  );

  assert.equal(
    validateTransactionInput({
      amount: 0,
      type: 'expense',
      category: 'Dining',
      date: '2026-12-10',
    }).valid,
    false
  );

  assert.equal(
    validateTransactionInput({
      amount: Number.NaN,
      type: 'income',
      category: 'Salary',
      date: '2026-12-10',
    }).valid,
    false
  );

  assert.equal(
    validateTransactionInput({
      amount: '12.345',
      type: 'expense',
      category: 'Dining',
      date: '2026-12-10',
    }).valid,
    false
  );

  // Mismatched category for type
  assert.equal(
    validateTransactionInput({
      amount: '50',
      type: 'income',
      category: 'Groceries',
      date: '2026-12-10',
    }).valid,
    false
  );

  // Invalid calendar date
  assert.equal(
    validateTransactionInput({
      amount: '50',
      type: 'expense',
      category: 'Groceries',
      date: '2026-02-30',
    }).valid,
    false
  );

  // Valid transaction
  const ok = validateTransactionInput({
    amount: '84.50',
    type: 'expense',
    category: 'Dining',
    date: '2026-12-11',
    notes: 'Sushi dinner',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.data?.amount, 84.5);
  assert.equal(ok.data?.notes, 'Sushi dinner');
});

test('validateBudgetInput validates limits and rejects negative or NaN values', () => {
  assert.equal(
    validateBudgetInput({ month: '2026-12', category: 'Dining', limit: -10 }).valid,
    false
  );
  assert.equal(
    validateBudgetInput({ month: '2026-12', category: 'Dining', limit: 'abc' }).valid,
    false
  );
  assert.equal(
    validateBudgetInput({ month: '2026-12', category: 'Salary', limit: 500 }).valid,
    false
  );
  const zeroRes = validateBudgetInput({ month: '2026-12', category: 'Dining', limit: '0' });
  assert.equal(zeroRes.valid, true);
  assert.equal(zeroRes.data?.limit, 0);
});

test('computeDashboardSummary calculates balances, breakdown, and budget statuses', () => {
  const summary = computeDashboardSummary(
    sampleTransactions,
    {
      Housing: 1700,
      Groceries: 500, // 420.5 / 500 = 84.1% -> warning
      Dining: 300, // 340 / 300 = 113.33% -> exceeded
    },
    '2026-12'
  );

  assert.equal(summary.monthlyIncome, 4500);
  assert.equal(summary.monthlyExpenses, 2410.5);
  assert.equal(summary.monthlyNet, 2089.5);
  // All-time balance includes Nov $2,000 income
  assert.equal(summary.totalBalance, 4089.5);
  assert.equal(summary.categoryBreakdown.length, 3);
  assert.equal(summary.categoryBreakdown[0].category, 'Housing');

  const groceries = summary.budgetProgress.find((b) => b.category === 'Groceries')!;
  assert.equal(groceries.status, 'warning');
  assert.equal(groceries.remaining, 79.5);

  const dining = summary.budgetProgress.find((b) => b.category === 'Dining')!;
  assert.equal(dining.status, 'exceeded');
  assert.equal(dining.remaining, -40);

  assert.equal(summary.monthlyTrend.length, 6);
  assert.equal(summary.monthlyTrend[5].month, '2026-12');
  assert.equal(summary.monthlyTrend[4].month, '2026-11');
  assert.equal(summary.monthlyTrend[4].income, 2000);
});

test('filterTransactions filters by date range, category, type, and search term', () => {
  const onlyDining = filterTransactions(sampleTransactions, { category: 'Dining' });
  assert.equal(onlyDining.length, 1);
  assert.equal(onlyDining[0].id, 't4');

  const decEarly = filterTransactions(sampleTransactions, {
    startDate: '2026-12-01',
    endDate: '2026-12-05',
  });
  assert.equal(decEarly.length, 3);

  const searchNotes = filterTransactions(sampleTransactions, { search: 'farmers' });
  assert.equal(searchNotes.length, 1);
  assert.equal(searchNotes[0].id, 't3');
});

test('generateTransactionsCsv properly escapes commas and neutralizes formula injection', () => {
  const maliciousTx: Transaction = {
    id: 'x1',
    amount: 19.99,
    type: 'expense',
    category: 'Dining',
    date: '2026-12-10',
    notes: '=SUM(A1:A2), "special"',
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-10T00:00:00.000Z',
  };
  const csv = generateTransactionsCsv([maliciousTx]);
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes(`"'=SUM(A1:A2), ""special"""`));
  assert.ok(lines[1].includes('-19.99'));
});

test('shiftMonth crosses year boundaries accurately', () => {
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
});

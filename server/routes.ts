import crypto from 'node:crypto';
import express, { type Router } from 'express';
import {
  ALL_CATEGORIES,
  computeDashboardSummary,
  filterTransactions,
  generateTransactionsCsv,
  isExpenseCategory,
  isValidMonth,
  validateBudgetInput,
  validateTransactionInput,
  type Category,
  type Transaction,
  type TransactionType,
} from '../src/lib/finance.ts';
import {
  getBudgetsForMonth,
  mutateLedger,
  readLedger,
  upsertBudgetInData,
} from './store.ts';

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function parseQueryFilters(query: express.Request['query']) {
  const search = typeof query.search === 'string' ? query.search.slice(0, 120) : '';
  const rawType = typeof query.type === 'string' ? query.type : 'all';
  const type: 'all' | TransactionType =
    rawType === 'income' || rawType === 'expense' ? rawType : 'all';

  const rawCategory = typeof query.category === 'string' ? query.category : 'all';
  const category: 'all' | Category = (ALL_CATEGORIES as readonly string[]).includes(
    rawCategory
  )
    ? (rawCategory as Category)
    : 'all';

  const startDate = typeof query.startDate === 'string' ? query.startDate : '';
  const endDate = typeof query.endDate === 'string' ? query.endDate : '';
  const month = typeof query.month === 'string' ? query.month : '';

  return { search, type, category, startDate, endDate, month };
}

export function createApiRouter(): Router {
  const router = express.Router();

  // Health check
  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // GET /api/transactions — list and filter transactions
  router.get('/transactions', async (req, res, next) => {
    try {
      const ledger = await readLedger();
      const { search, type, category, startDate, endDate, month } = parseQueryFilters(
        req.query
      );

      let list = ledger.transactions;
      if (month && isValidMonth(month)) {
        list = list.filter((tx) => tx.date.startsWith(month));
      }

      const filtered = filterTransactions(list, {
        search,
        type,
        category,
        startDate,
        endDate,
      });

      res.json({ transactions: filtered });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/transactions/export — export filtered transactions as CSV
  router.get('/transactions/export', async (req, res, next) => {
    try {
      const ledger = await readLedger();
      const { search, type, category, startDate, endDate, month } = parseQueryFilters(
        req.query
      );

      let list = ledger.transactions;
      if (month && isValidMonth(month)) {
        list = list.filter((tx) => tx.date.startsWith(month));
      }

      const filtered = filterTransactions(list, {
        search,
        type,
        category,
        startDate,
        endDate,
      });

      const csv = generateTransactionsCsv(filtered);
      const safeSuffix = month && isValidMonth(month) ? month : 'all';
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="clearledger-transactions-${safeSuffix}.csv"`
      );
      res.send(csv);
    } catch (err) {
      next(err);
    }
  });

  // POST /api/transactions — create transaction
  router.post('/transactions', async (req, res, next) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const validation = validateTransactionInput({
        amount: body.amount,
        type: body.type,
        category: body.category,
        date: body.date,
        notes: body.notes,
      });

      if (!validation.valid || !validation.data) {
        res.status(400).json({
          error: 'Invalid transaction input',
          details: validation.errors,
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const newTx: Transaction = {
        id: `tx-${crypto.randomUUID()}`,
        amount: validation.data.amount,
        type: validation.data.type,
        category: validation.data.category,
        date: validation.data.date,
        notes: validation.data.notes,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await mutateLedger((data) => {
        data.transactions.unshift(newTx);
      });

      res.status(201).json({ transaction: newTx });
    } catch (err) {
      next(err);
    }
  });

  // PUT /api/transactions/:id — update transaction
  router.put('/transactions/:id', async (req, res, next) => {
    try {
      const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
      if (!id || id.length > 80) {
        res.status(400).json({ error: 'Invalid transaction ID' });
        return;
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const validation = validateTransactionInput({
        amount: body.amount,
        type: body.type,
        category: body.category,
        date: body.date,
        notes: body.notes,
      });

      if (!validation.valid || !validation.data) {
        res.status(400).json({
          error: 'Invalid transaction input',
          details: validation.errors,
        });
        return;
      }

      const updated = await mutateLedger((data) => {
        const idx = data.transactions.findIndex((tx) => tx.id === id);
        if (idx === -1) return null;
        const existing = data.transactions[idx];
        const nextTx: Transaction = {
          ...existing,
          amount: validation.data!.amount,
          type: validation.data!.type,
          category: validation.data!.category,
          date: validation.data!.date,
          notes: validation.data!.notes,
          updatedAt: new Date().toISOString(),
        };
        data.transactions[idx] = nextTx;
        return nextTx;
      });

      if (!updated) {
        res.status(404).json({ error: 'Transaction not found' });
        return;
      }

      res.json({ transaction: updated });
    } catch (err) {
      next(err);
    }
  });

  // DELETE /api/transactions/:id — delete transaction
  router.delete('/transactions/:id', async (req, res, next) => {
    try {
      const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
      if (!id || id.length > 80) {
        res.status(400).json({ error: 'Invalid transaction ID' });
        return;
      }

      const deleted = await mutateLedger((data) => {
        const idx = data.transactions.findIndex((tx) => tx.id === id);
        if (idx === -1) return false;
        data.transactions.splice(idx, 1);
        return true;
      });

      if (!deleted) {
        res.status(404).json({ error: 'Transaction not found' });
        return;
      }

      res.json({ deleted: true, id });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/budgets?month=YYYY-MM
  router.get('/budgets', async (req, res, next) => {
    try {
      const rawMonth = typeof req.query.month === 'string' ? req.query.month : '';
      const month = isValidMonth(rawMonth) ? rawMonth : getCurrentMonth();
      const ledger = await readLedger();
      const budgets = getBudgetsForMonth(ledger, month);
      res.json({ month, budgets });
    } catch (err) {
      next(err);
    }
  });

  // PUT /api/budgets — upsert a monthly budget limit for a category
  router.put('/budgets', async (req, res, next) => {
    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const validation = validateBudgetInput({
        month: body.month,
        category: body.category,
        limit: body.limit,
      });

      if (!validation.valid || !validation.data) {
        res.status(400).json({
          error: 'Invalid budget input',
          details: validation.errors,
        });
        return;
      }

      const { month, category, limit } = validation.data;
      const budgets = await mutateLedger((data) =>
        upsertBudgetInData(data, month, category, limit)
      );

      res.json({ month, budgets });
    } catch (err) {
      next(err);
    }
  });

  // DELETE /api/budgets/:month/:category
  router.delete('/budgets/:month/:category', async (req, res, next) => {
    try {
      const { month, category } = req.params;
      if (!isValidMonth(month) || !isExpenseCategory(category)) {
        res.status(400).json({ error: 'Invalid month or expense category' });
        return;
      }

      const budgets = await mutateLedger((data) =>
        upsertBudgetInData(data, month, category, 0)
      );

      res.json({ month, budgets });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/summary?month=YYYY-MM
  router.get('/summary', async (req, res, next) => {
    try {
      const rawMonth = typeof req.query.month === 'string' ? req.query.month : '';
      const month = isValidMonth(rawMonth) ? rawMonth : getCurrentMonth();
      const ledger = await readLedger();
      const budgetsForMonth = getBudgetsForMonth(ledger, month);
      const summary = computeDashboardSummary(
        ledger.transactions,
        budgetsForMonth,
        month
      );
      res.json({ summary });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

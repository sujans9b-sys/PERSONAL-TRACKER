import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  getCategoriesForType,
  validateTransactionInput,
  type Category,
  type Transaction,
  type TransactionInput,
  type TransactionType,
} from '../../lib/finance';
import { ApiError } from '../../lib/api';

interface TransactionModalProps {
  open: boolean;
  editingTransaction: Transaction | null;
  defaultDate: string;
  onClose: () => void;
  onSubmit: (input: TransactionInput, editingId?: string) => Promise<void>;
}

export function TransactionModal({
  open,
  editingTransaction,
  defaultDate,
  onClose,
  onSubmit,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category>('Groceries');
  const [date, setDate] = useState(defaultDate);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setDate(editingTransaction.date);
      setNotes(editingTransaction.notes);
    } else {
      setType('expense');
      setAmount('');
      setCategory('Groceries');
      setDate(defaultDate);
      setNotes('');
    }
    setErrors({});
    setFormError(null);
    setSubmitting(false);
  }, [open, editingTransaction, defaultDate]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const categories = getCategoriesForType(type);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCats = getCategoriesForType(nextType);
    if (!nextCats.includes(category)) {
      setCategory(nextCats[0]);
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next.type;
      delete next.category;
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validation = validateTransactionInput({
      amount,
      type,
      category,
      date,
      notes,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit(
        {
          amount: validation.data!.amount,
          type: validation.data!.type,
          category: validation.data!.category,
          date: validation.data!.date,
          notes: validation.data!.notes,
        },
        editingTransaction?.id
      );
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setErrors(err.details);
        setFormError(err.message);
      } else {
        setFormError(
          err instanceof Error ? err.message : 'Unable to save transaction.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-modal-title"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="transaction-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              {editingTransaction ? 'Edit Transaction' : 'Add Transaction'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {editingTransaction
                ? 'Update the details of this ledger entry.'
                : 'Record a new expense or income entry.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {/* Type segmented toggle */}
          <div>
            <span className="block text-xs font-medium text-slate-700">
              Transaction Type
            </span>
            <div
              role="group"
              aria-label="Transaction type"
              className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                aria-pressed={type === 'expense'}
                className={`rounded-md py-2 text-xs font-medium transition-colors ${
                  type === 'expense'
                    ? 'bg-white text-rose-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                - Expense
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                aria-pressed={type === 'income'}
                className={`rounded-md py-2 text-xs font-medium transition-colors ${
                  type === 'income'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                + Income
              </button>
            </div>
          </div>

          {/* Amount */}
          <div>
            <label
              htmlFor="tx-amount"
              className="block text-xs font-medium text-slate-700"
            >
              Amount (USD)
            </label>
            <div className="relative mt-1.5">
              <span
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-slate-400"
                aria-hidden="true"
              >
                $
              </span>
              <input
                id="tx-amount"
                name="amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (errors.amount) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.amount;
                      return next;
                    });
                  }
                }}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? 'tx-amount-error' : undefined}
                autoFocus
                className={`w-full rounded-lg border bg-white py-2.5 pr-3 pl-7 font-mono text-sm text-slate-900 tabular-nums transition-colors focus:outline-none ${
                  errors.amount
                    ? 'border-rose-500 focus:border-rose-600'
                    : 'border-slate-300 focus:border-slate-900'
                }`}
              />
            </div>
            {errors.amount && (
              <p
                id="tx-amount-error"
                role="alert"
                className="mt-1 text-xs text-rose-700"
              >
                {errors.amount}
              </p>
            )}
          </div>

          {/* Category + Date row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-category"
                className="block text-xs font-medium text-slate-700"
              >
                Category
              </label>
              <select
                id="tx-category"
                name="category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                aria-invalid={Boolean(errors.category)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p role="alert" className="mt-1 text-xs text-rose-700">
                  {errors.category}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-slate-700"
              >
                Date
              </label>
              <input
                id="tx-date"
                name="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-invalid={Boolean(errors.date)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
              {errors.date && (
                <p role="alert" className="mt-1 text-xs text-rose-700">
                  {errors.date}
                </p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="tx-notes"
              className="block text-xs font-medium text-slate-700"
            >
              Notes
            </label>
            <input
              id="tx-notes"
              name="notes"
              type="text"
              maxLength={240}
              placeholder="Merchant, description, or reference"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
            {errors.notes && (
              <p role="alert" className="mt-1 text-xs text-rose-700">
                {errors.notes}
              </p>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
            >
              {submitting
                ? 'Saving...'
                : editingTransaction
                  ? 'Save Changes'
                  : 'Add Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

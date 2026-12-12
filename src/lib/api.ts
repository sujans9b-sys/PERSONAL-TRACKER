import type {
  DashboardSummary,
  ExpenseCategory,
  Transaction,
  TransactionFilters,
  TransactionInput,
} from './finance';

export class ApiError extends Error {
  status: number;
  details?: Record<string, string>;

  constructor(message: string, status: number, details?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      typeof payload.error === 'string'
        ? payload.error
        : `Request failed with status ${response.status}`,
      response.status,
      typeof payload.details === 'object' ? payload.details : undefined
    );
  }
  return payload as T;
}

export async function fetchSummary(month: string): Promise<DashboardSummary> {
  const params = new URLSearchParams({ month });
  const data = await requestJson<{ summary: DashboardSummary }>(
    `/api/summary?${params.toString()}`
  );
  return data.summary;
}

export async function fetchTransactions(
  filters?: Partial<TransactionFilters> & { month?: string }
): Promise<Transaction[]> {
  const params = new URLSearchParams();
  if (filters?.search) params.set('search', filters.search);
  if (filters?.type && filters.type !== 'all') params.set('type', filters.type);
  if (filters?.category && filters.category !== 'all') {
    params.set('category', filters.category);
  }
  if (filters?.startDate) params.set('startDate', filters.startDate);
  if (filters?.endDate) params.set('endDate', filters.endDate);
  if (filters?.month) params.set('month', filters.month);

  const query = params.toString();
  const data = await requestJson<{ transactions: Transaction[] }>(
    `/api/transactions${query ? `?${query}` : ''}`
  );
  return data.transactions;
}

export async function createTransaction(
  input: TransactionInput
): Promise<Transaction> {
  const data = await requestJson<{ transaction: Transaction }>('/api/transactions', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.transaction;
}

export async function updateTransaction(
  id: string,
  input: TransactionInput
): Promise<Transaction> {
  const data = await requestJson<{ transaction: Transaction }>(
    `/api/transactions/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(input),
    }
  );
  return data.transaction;
}

export async function deleteTransaction(id: string): Promise<void> {
  await requestJson<{ deleted: boolean }>(
    `/api/transactions/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function upsertBudget(
  month: string,
  category: ExpenseCategory,
  limit: number
): Promise<Partial<Record<ExpenseCategory, number>>> {
  const data = await requestJson<{
    month: string;
    budgets: Partial<Record<ExpenseCategory, number>>;
  }>('/api/budgets', {
    method: 'PUT',
    body: JSON.stringify({ month, category, limit }),
  });
  return data.budgets;
}

export function buildExportCsvUrl(
  filters: Partial<TransactionFilters> & { month?: string }
): string {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.type && filters.type !== 'all') params.set('type', filters.type);
  if (filters.category && filters.category !== 'all') {
    params.set('category', filters.category);
  }
  if (filters.startDate) params.set('startDate', filters.startDate);
  if (filters.endDate) params.set('endDate', filters.endDate);
  if (filters.month) params.set('month', filters.month);
  const query = params.toString();
  return `/api/transactions/export${query ? `?${query}` : ''}`;
}

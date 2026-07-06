const BASE = '';

export interface Transaction {
  id: string;
  userId: string;
  amount: string;
  type: 'income' | 'expense';
  categoryId: number | null;
  rawMessage: string | null;
  parsedConfidence: string | null;
  userCorrected: boolean;
  occurredAt: string;
  createdAt: string;
  note: string | null;
  category: Category | null;
}

export interface Category {
  id: number;
  name: string;
  type: 'income' | 'expense';
  keywords: string[];
}

export interface Summary {
  income: number;
  expense: number;
  net: number;
  savingsRate: number;
  txCount: number;
  period: string;
  from: string;
  to: string;
}

export interface CategoryBreakdown {
  categoryId: number | null;
  categoryName: string;
  amount: number;
  count: number;
}

export interface TrendPoint {
  date: string;
  income: number;
  expense: number;
}

export interface TransactionList {
  transactions: Transaction[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json();
}

// Dashboard
export const api = {
  dashboard: {
    summary: (period: 'week' | 'month' | 'year' = 'month') =>
      request<Summary>(`/api/dashboard/summary?period=${period}`),
    byCategory: (period: 'week' | 'month' | 'year' = 'month') =>
      request<CategoryBreakdown[]>(`/api/dashboard/by-category?period=${period}`),
    trend: (granularity: 'day' | 'week' | 'month' = 'day', days = 30) =>
      request<TrendPoint[]>(`/api/dashboard/trend?granularity=${granularity}&days=${days}`),
  },

  transactions: {
    list: (params?: { from?: string; to?: string; categoryId?: number; type?: string; page?: number }) => {
      const q = new URLSearchParams();
      if (params?.from) q.set('from', params.from);
      if (params?.to) q.set('to', params.to);
      if (params?.categoryId) q.set('categoryId', String(params.categoryId));
      if (params?.type) q.set('type', params.type);
      if (params?.page) q.set('page', String(params.page));
      return request<TransactionList>(`/api/transactions?${q.toString()}`);
    },
    create: (data: { amount: number; type: 'income' | 'expense'; categoryId?: number; occurredAt?: string; note?: string }) =>
      request<Transaction>('/api/transactions', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<{ amount: number; type: string; categoryId: number; note: string; userCorrected: boolean }>) =>
      request<Transaction>(`/api/transactions/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) =>
      request<void>(`/api/transactions/${id}`, { method: 'DELETE' }),
  },

  categories: {
    list: () => request<Category[]>('/api/categories'),
    create: (data: { name: string; type: 'income' | 'expense'; keywords?: string[] }) =>
      request<Category>('/api/categories', { method: 'POST', body: JSON.stringify(data) }),
  },

  suggestions: {
    get: () => request<{ suggestions: string[] }>('/api/suggestions'),
  },

  chat: {
    send: (message: string) =>
      request<{ reply: string }>('/webhook/dev', { method: 'POST', body: JSON.stringify({ message }) }),
  },

  export: () => {
    window.open('/api/export', '_blank');
  },
};

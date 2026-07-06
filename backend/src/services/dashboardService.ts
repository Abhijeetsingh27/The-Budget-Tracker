import { Prisma } from '@prisma/client';
import prisma from '../lib/prisma';

export interface DateRange {
  from: Date;
  to: Date;
}

export function getPeriodRange(period: 'week' | 'month' | 'year'): DateRange {
  const now = new Date();
  const from = new Date(now);

  if (period === 'week') {
    from.setDate(from.getDate() - 7);
  } else if (period === 'month') {
    from.setDate(1);
    from.setHours(0, 0, 0, 0);
  } else {
    from.setMonth(0, 1);
    from.setHours(0, 0, 0, 0);
  }

  return { from, to: now };
}

export function startOfMonth(offset = 0): Date {
  const d = new Date();
  d.setMonth(d.getMonth() + offset, 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfMonth(offset = 0): Date {
  const d = new Date();
  d.setMonth(d.getMonth() + offset + 1, 0);
  d.setHours(23, 59, 59, 999);
  return d;
}

export async function getSummary(userId: string, from: Date, to: Date) {
  const rows = await prisma.transaction.groupBy({
    by: ['type'],
    where: {
      userId,
      occurredAt: { gte: from, lte: to },
    },
    _sum: { amount: true },
    _count: { id: true },
  });

  const income = Number(rows.find((r) => r.type === 'income')?._sum.amount ?? 0);
  const expense = Number(rows.find((r) => r.type === 'expense')?._sum.amount ?? 0);
  const net = income - expense;
  const savingsRate = income > 0 ? net / income : 0;
  const txCount = rows.reduce((acc, r) => acc + r._count.id, 0);

  return { income, expense, net, savingsRate, txCount };
}

export async function getByCategory(userId: string, from: Date, to: Date) {
  const rows = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where: {
      userId,
      occurredAt: { gte: from, lte: to },
      type: 'expense',
    },
    _sum: { amount: true },
    _count: { id: true },
    orderBy: { _sum: { amount: 'desc' } },
  });

  // Enrich with category names
  const categories = await prisma.category.findMany();
  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  return rows.map((r) => ({
    categoryId: r.categoryId,
    categoryName: catMap.get(r.categoryId ?? 0) ?? 'Other',
    amount: Number(r._sum.amount ?? 0),
    count: r._count.id,
  }));
}

export async function getTrend(
  userId: string,
  granularity: 'day' | 'week' | 'month',
  days = 30
) {
  const from = new Date();
  from.setDate(from.getDate() - days);

  const transactions = await prisma.transaction.findMany({
    where: { userId, occurredAt: { gte: from } },
    select: { occurredAt: true, amount: true, type: true },
    orderBy: { occurredAt: 'asc' },
  });

  // Bucket by granularity
  const buckets = new Map<string, { date: string; income: number; expense: number }>();

  for (const tx of transactions) {
    let key: string;
    const d = new Date(tx.occurredAt);

    if (granularity === 'day') {
      key = d.toISOString().split('T')[0];
    } else if (granularity === 'week') {
      // ISO week start (Monday)
      const day = d.getDay() || 7;
      const weekStart = new Date(d);
      weekStart.setDate(d.getDate() - day + 1);
      key = weekStart.toISOString().split('T')[0];
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }

    if (!buckets.has(key)) {
      buckets.set(key, { date: key, income: 0, expense: 0 });
    }
    const bucket = buckets.get(key)!;
    if (tx.type === 'income') {
      bucket.income += Number(tx.amount);
    } else {
      bucket.expense += Number(tx.amount);
    }
  }

  return Array.from(buckets.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export async function getRecentTransactions(userId: string, limit = 5) {
  return prisma.transaction.findMany({
    where: { userId },
    include: { category: true },
    orderBy: { occurredAt: 'desc' },
    take: limit,
  });
}

export async function getTopCategories(userId: string, from: Date, to: Date, limit = 3) {
  return getByCategory(userId, from, to).then((cats) => cats.slice(0, limit));
}

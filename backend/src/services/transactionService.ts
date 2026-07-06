import { Prisma } from '@prisma/client';
import prisma from '../lib/prisma';

export interface CreateTransactionInput {
  userId: string;
  amount: number;
  type: 'income' | 'expense';
  categoryId?: number;
  rawMessage?: string;
  parsedConfidence?: number;
  occurredAt?: Date;
  note?: string;
}

export interface UpdateTransactionInput {
  amount?: number;
  type?: 'income' | 'expense';
  categoryId?: number;
  occurredAt?: Date;
  note?: string;
  userCorrected?: boolean;
}

export interface TransactionFilters {
  userId: string;
  from?: Date;
  to?: Date;
  categoryId?: number;
  type?: 'income' | 'expense';
  page?: number;
  limit?: number;
}

export async function createTransaction(input: CreateTransactionInput) {
  return prisma.transaction.create({
    data: {
      userId: input.userId,
      amount: new Prisma.Decimal(input.amount),
      type: input.type,
      categoryId: input.categoryId ?? null,
      rawMessage: input.rawMessage ?? null,
      parsedConfidence: input.parsedConfidence != null
        ? new Prisma.Decimal(input.parsedConfidence)
        : null,
      occurredAt: input.occurredAt ?? new Date(),
      note: input.note ?? null,
    },
    include: { category: true },
  });
}

export async function listTransactions(filters: TransactionFilters) {
  const { userId, from, to, categoryId, type, page = 1, limit = 50 } = filters;

  const where: Prisma.TransactionWhereInput = {
    userId,
    ...(from || to ? { occurredAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(type ? { type } : {}),
  };

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: { category: true },
      orderBy: { occurredAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  return { transactions, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getTransactionById(id: string) {
  return prisma.transaction.findUnique({
    where: { id },
    include: { category: true },
  });
}

export async function updateTransaction(id: string, input: UpdateTransactionInput) {
  return prisma.transaction.update({
    where: { id },
    data: {
      ...(input.amount != null ? { amount: new Prisma.Decimal(input.amount) } : {}),
      ...(input.type ? { type: input.type } : {}),
      ...(input.categoryId != null ? { categoryId: input.categoryId } : {}),
      ...(input.occurredAt ? { occurredAt: input.occurredAt } : {}),
      ...(input.note !== undefined ? { note: input.note } : {}),
      ...(input.userCorrected != null ? { userCorrected: input.userCorrected } : {}),
    },
    include: { category: true },
  });
}

export async function deleteTransaction(id: string) {
  return prisma.transaction.delete({ where: { id } });
}

export async function findOrCreateUser(whatsappNumber: string, displayName?: string) {
  return prisma.user.upsert({
    where: { whatsappNumber },
    update: {},
    create: { whatsappNumber, displayName: displayName ?? 'User' },
  });
}

export async function getUserByWhatsApp(whatsappNumber: string) {
  return prisma.user.findUnique({ where: { whatsappNumber } });
}

export async function getChatSession(userId: string) {
  return prisma.chatSession.findFirst({ where: { userId } });
}

export async function upsertChatSession(
  userId: string,
  lastTransactionId: string | null,
  awaitingConfirmation: boolean
) {
  const existing = await prisma.chatSession.findFirst({ where: { userId } });
  if (existing) {
    return prisma.chatSession.update({
      where: { id: existing.id },
      data: { lastTransactionId, awaitingConfirmation, updatedAt: new Date() },
    });
  }
  return prisma.chatSession.create({
    data: { userId, lastTransactionId, awaitingConfirmation },
  });
}

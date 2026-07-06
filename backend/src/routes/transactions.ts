import { Router, Request, Response } from 'express';
import { z } from 'zod';
import {
  createTransaction,
  listTransactions,
  updateTransaction,
  deleteTransaction,
  getTransactionById,
} from '../services/transactionService';

const router = Router();

const CreateTxSchema = z.object({
  amount: z.number().positive(),
  type: z.enum(['income', 'expense']),
  categoryId: z.number().int().optional(),
  occurredAt: z.string().datetime().optional(),
  note: z.string().optional(),
});

const UpdateTxSchema = z.object({
  amount: z.number().positive().optional(),
  type: z.enum(['income', 'expense']).optional(),
  categoryId: z.number().int().optional(),
  occurredAt: z.string().datetime().optional(),
  note: z.string().optional(),
  userCorrected: z.boolean().optional(),
});

// POST /api/transactions
router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const body = CreateTxSchema.parse(req.body);
    const tx = await createTransaction({
      userId,
      amount: body.amount,
      type: body.type,
      categoryId: body.categoryId,
      occurredAt: body.occurredAt ? new Date(body.occurredAt) : new Date(),
      note: body.note,
    });
    res.status(201).json(tx);
  } catch (err: any) {
    if (err?.name === 'ZodError') { res.status(400).json({ error: err.errors }); return; }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/transactions
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const { from, to, categoryId, type, page, limit } = req.query;

    const result = await listTransactions({
      userId,
      from: from ? new Date(from as string) : undefined,
      to: to ? new Date(to as string) : undefined,
      categoryId: categoryId ? parseInt(categoryId as string) : undefined,
      type: type as 'income' | 'expense' | undefined,
      page: page ? parseInt(page as string) : 1,
      limit: limit ? parseInt(limit as string) : 50,
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/transactions/:id
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await getTransactionById(id);
    if (!existing) { res.status(404).json({ error: 'Transaction not found' }); return; }
    // Ensure user owns this transaction
    if (existing.userId !== req.userId) { res.status(403).json({ error: 'Forbidden' }); return; }

    const body = UpdateTxSchema.parse(req.body);
    const tx = await updateTransaction(id, {
      ...body,
      occurredAt: body.occurredAt ? new Date(body.occurredAt) : undefined,
      userCorrected: true,
    });
    res.json(tx);
  } catch (err: any) {
    if (err?.name === 'ZodError') { res.status(400).json({ error: err.errors }); return; }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/transactions/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await getTransactionById(id);
    if (!existing) { res.status(404).json({ error: 'Transaction not found' }); return; }
    if (existing.userId !== req.userId) { res.status(403).json({ error: 'Forbidden' }); return; }

    await deleteTransaction(id);
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

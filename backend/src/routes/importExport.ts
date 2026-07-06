import { Router, Request, Response } from 'express';
import multer from 'multer';
import { parse } from 'csv-parse';
import { stringify } from 'csv-stringify';
import { Readable } from 'stream';
import prisma from '../lib/prisma';
import { createTransaction } from '../services/transactionService';
import { categorize } from '../services/categorizer';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// POST /api/import
router.post('/', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    if (!req.file) { res.status(400).json({ error: 'No file uploaded' }); return; }

    const buffer = req.file.buffer.toString('utf-8');
    const rows: Record<string, string>[] = [];

    await new Promise<void>((resolve, reject) => {
      Readable.from(buffer)
        .pipe(parse({ columns: true, skip_empty_lines: true, trim: true }))
        .on('data', (row: Record<string, string>) => rows.push(row))
        .on('end', resolve)
        .on('error', reject);
    });

    let imported = 0;
    let failed = 0;

    for (const row of rows) {
      try {
        const amount = parseFloat(row.amount?.replace(/[,₹]/g, '') || '0');
        if (!amount || isNaN(amount)) { failed++; continue; }

        const type = (row.type?.toLowerCase() === 'income' ? 'income' : 'expense') as 'income' | 'expense';
        const note = row.note || row.description || row.category || '';
        const occurredAt = row.date ? new Date(row.date) : new Date();
        if (isNaN(occurredAt.getTime())) { failed++; continue; }

        const catResult = await categorize(note, type);
        await createTransaction({ userId, amount, type, categoryId: catResult.categoryId, rawMessage: note, parsedConfidence: catResult.confidence, occurredAt, note });
        imported++;
      } catch { failed++; }
    }

    res.json({ imported, failed, total: rows.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Import failed' });
  }
});

// GET /api/export
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const transactions = await prisma.transaction.findMany({
      where: { userId },
      include: { category: true },
      orderBy: { occurredAt: 'desc' },
    });

    const rows = transactions.map((tx) => ({
      id: tx.id,
      date: tx.occurredAt.toISOString().split('T')[0],
      amount: Number(tx.amount),
      type: tx.type,
      category: tx.category?.name ?? 'Other',
      note: tx.note ?? '',
      confidence: Number(tx.parsedConfidence ?? 0),
      user_corrected: tx.userCorrected,
      created_at: tx.createdAt.toISOString(),
    }));

    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="transactions-${new Date().toISOString().split('T')[0]}.csv"`,
    });

    stringify(rows, { header: true }).pipe(res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Export failed' });
  }
});

export default router;

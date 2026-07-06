import { Router, Request, Response } from 'express';
import prisma from '../lib/prisma';

const router = Router();

// GET /api/categories
router.get('/', async (_req: Request, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
    });
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/categories
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, type, keywords } = req.body;
    if (!name || !type) {
      res.status(400).json({ error: 'name and type are required' });
      return;
    }
    if (!['income', 'expense'].includes(type)) {
      res.status(400).json({ error: 'type must be income or expense' });
      return;
    }

    const cat = await prisma.category.create({
      data: {
        name,
        type,
        keywords: Array.isArray(keywords) ? keywords : [],
      },
    });
    res.status(201).json(cat);
  } catch (err: any) {
    if (err?.code === 'P2002') {
      res.status(409).json({ error: 'Category name already exists' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/categories/:id
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { keywords } = req.body;

    const cat = await prisma.category.update({
      where: { id: parseInt(id) },
      data: {
        ...(Array.isArray(keywords) ? { keywords } : {}),
      },
    });
    res.json(cat);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

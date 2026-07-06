import { Router, Request, Response } from 'express';
import { getSummary, getByCategory, getTrend, getPeriodRange } from '../services/dashboardService';

const router = Router();

// GET /api/dashboard/summary?period=week|month|year
router.get('/summary', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const period = (req.query.period as 'week' | 'month' | 'year') || 'month';
    const { from, to } = getPeriodRange(period);
    const summary = await getSummary(userId, from, to);
    res.json({ ...summary, period, from, to });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/dashboard/by-category?period=week|month|year
router.get('/by-category', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const period = (req.query.period as 'week' | 'month' | 'year') || 'month';
    const { from, to } = getPeriodRange(period);
    const data = await getByCategory(userId, from, to);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/dashboard/trend?granularity=day|week|month&days=30
router.get('/trend', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const granularity = (req.query.granularity as 'day' | 'week' | 'month') || 'day';
    const days = req.query.days ? parseInt(req.query.days as string) : 30;
    const data = await getTrend(userId, granularity, days);
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

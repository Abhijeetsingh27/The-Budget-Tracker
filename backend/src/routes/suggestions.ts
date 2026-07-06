import { Router, Request, Response } from 'express';
import { getSuggestions } from '../services/suggestionService';

const router = Router();

// GET /api/suggestions
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.userId!;
    const suggestions = await getSuggestions(userId);
    res.json({ suggestions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

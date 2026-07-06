import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import { authenticate } from './middleware/authenticate';

import webhookRouter from './routes/webhook';
import authRouter from './routes/auth';
import transactionsRouter from './routes/transactions';
import categoriesRouter from './routes/categories';
import dashboardRouter from './routes/dashboard';
import suggestionsRouter from './routes/suggestions';
import importExportRouter from './routes/importExport';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Middleware
app.use(cors({
  origin: [FRONTEND_URL, 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check (public)
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', ts: new Date().toISOString() });
});

// Public routes — no auth required
app.use('/webhook', webhookRouter);       // Meta WhatsApp webhook
app.use('/api/auth', authRouter);          // Login / OTP

// Protected routes — JWT required
app.use('/api/transactions', authenticate, transactionsRouter);
app.use('/api/categories', authenticate, categoriesRouter);
app.use('/api/dashboard', authenticate, dashboardRouter);
app.use('/api/suggestions', authenticate, suggestionsRouter);
app.use('/api/import', authenticate, importExportRouter);
app.use('/api/export', authenticate, importExportRouter);

// 404
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Unhandled Error]', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n🚀 WhatsApp Budget Tracker API`);
  console.log(`   Backend:  http://localhost:${PORT}`);
  console.log(`   Health:   http://localhost:${PORT}/health`);
  console.log(`   Dev chat: POST http://localhost:${PORT}/webhook/dev`);
  console.log(`   Meta WhatsApp configured: ${!!(process.env.META_ACCESS_TOKEN && process.env.META_PHONE_NUMBER_ID)}`);
  console.log(`   Gemini configured: ${!!process.env.GEMINI_API_KEY}`);
  console.log(`   Frontend: ${FRONTEND_URL}\n`);
});

export default app;

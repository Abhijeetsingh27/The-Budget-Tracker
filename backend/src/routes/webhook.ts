import { Router, Request, Response } from 'express';
import { parseMessage, parseCommand } from '../services/parser';
import { categorize } from '../services/categorizer';
import {
  createTransaction,
  findOrCreateUser,
  getChatSession,
  upsertChatSession,
  updateTransaction,
} from '../services/transactionService';
import { getSummary, getByCategory, getPeriodRange } from '../services/dashboardService';
import { sendWhatsAppMessage } from '../lib/whatsapp';
import prisma from '../lib/prisma';

const router = Router();

const CONFIDENCE_THRESHOLD = 0.6;
const DEV_USER_NUMBER = process.env.DEV_USER_WHATSAPP || '+919999999999';
const ALLOWLIST = (process.env.WHATSAPP_ALLOWLIST || '')
  .split(',')
  .map((n) => n.trim())
  .filter(Boolean);
const META_VERIFY_TOKEN = process.env.META_VERIFY_TOKEN || 'budget_tracker_verify';

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

async function handleIncomingMessage(
  fromNumber: string,
  body: string,
  replyFn: (msg: string) => Promise<void>
): Promise<void> {
  const text = body.trim();

  // Allow-list check
  if (ALLOWLIST.length > 0 && !ALLOWLIST.includes(fromNumber) && fromNumber !== DEV_USER_NUMBER) {
    await replyFn("Sorry, you're not authorized to use this bot.");
    return;
  }

  const user = await findOrCreateUser(fromNumber);

  // Check session: awaiting category correction?
  const session = await getChatSession(user.id);
  if (session?.awaitingConfirmation && session.lastTransactionId) {
    const cats = await prisma.category.findMany();
    const matchedCat = cats.find(
      (c) => c.name.toLowerCase() === text.toLowerCase()
    );

    if (matchedCat) {
      await updateTransaction(session.lastTransactionId, {
        categoryId: matchedCat.id,
        userCorrected: true,
      });
      await upsertChatSession(user.id, session.lastTransactionId, false);
      await replyFn(`✅ Updated to *${matchedCat.name}*. Thanks — I'll learn from this!`);
      return;
    }

    if (['yes', 'y', 'ok', 'correct', 'right'].includes(text.toLowerCase())) {
      await upsertChatSession(user.id, session.lastTransactionId, false);
      await replyFn('✅ Got it, kept as is!');
      return;
    }
  }

  // Special commands
  const command = parseCommand(text);
  if (command) {
    if (command === 'HELP') {
      await replyFn(
        `💡 *WhatsApp Budget Tracker Help*\n\n` +
        `*Log an expense:*\n• dining 100\n• spent 350 on groceries\n• uber 60 yesterday\n\n` +
        `*Log income:*\n• salary 75000\n• received 5000 freelance\n\n` +
        `*Commands:*\n• summary — this month's overview\n• report — category breakdown\n• help — show this message`
      );
      return;
    }

    if (command === 'SUMMARY') {
      const { from, to } = getPeriodRange('month');
      const s = await getSummary(user.id, from, to);
      await replyFn(
        `📊 *This Month's Summary*\n\n` +
        `💚 Income: ${formatINR(s.income)}\n` +
        `🔴 Expenses: ${formatINR(s.expense)}\n` +
        `💰 Net Saving: ${formatINR(s.net)}\n` +
        `📈 Savings Rate: ${(s.savingsRate * 100).toFixed(1)}%\n` +
        `📝 Transactions: ${s.txCount}`
      );
      return;
    }

    if (command === 'REPORT') {
      const { from, to } = getPeriodRange('month');
      const cats = await getByCategory(user.id, from, to);
      if (!cats.length) { await replyFn('No expense data this month yet.'); return; }
      const lines = cats.map((c) => `  • ${c.categoryName}: ${formatINR(c.amount)}`).join('\n');
      await replyFn(`📊 *Expenses by Category (This Month)*\n\n${lines}`);
      return;
    }
  }

  // Parse as transaction
  const parsed = parseMessage(text);
  if (!parsed) {
    await replyFn(
      `🤔 I couldn't find an amount.\n\nTry:\n• "dining 200"\n• "spent 500 on groceries"\n• Type *help* for examples.`
    );
    return;
  }

  const { amount, type, categoryHint, occurredAt } = parsed;
  const catResult = await categorize(categoryHint, type);

  const tx = await createTransaction({
    userId: user.id,
    amount,
    type,
    categoryId: catResult.categoryId,
    rawMessage: text,
    parsedConfidence: catResult.confidence,
    occurredAt,
    note: categoryHint ?? text,
  });

  const isLowConfidence = catResult.confidence < CONFIDENCE_THRESHOLD;

  if (isLowConfidence) {
    await upsertChatSession(user.id, tx.id, true);
    const catNames = await prisma.category.findMany({ select: { name: true } });
    const catList = catNames.map((c) => c.name).join(', ');
    await replyFn(
      `📝 Logged ${formatINR(amount)} — guessed *${catResult.categoryName}* (low confidence).\n\n` +
      `Is that right? Reply *YES* or send the correct category:\n${catList}`
    );
  } else {
    await upsertChatSession(user.id, tx.id, false);
    const emoji = type === 'income' ? '💚' : '🔴';
    await replyFn(
      `${emoji} Logged ${formatINR(amount)} under *${catResult.categoryName}* ✅\n` +
      `${occurredAt.toDateString()}\n\n_Reply with a category name to correct it._`
    );
  }
}

// ─── META WEBHOOK VERIFICATION (GET) ────────────────────────────────────────
// Meta calls this once when you configure the webhook in the developer portal.
// Set META_VERIFY_TOKEN in .env to match whatever you put in the Meta console.
router.get('/message', (req: Request, res: Response) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === META_VERIFY_TOKEN) {
    console.log('[Meta Webhook] Verification successful');
    res.status(200).send(challenge as string);
  } else {
    console.warn('[Meta Webhook] Verification failed — token mismatch');
    res.status(403).send('Forbidden');
  }
});

// ─── META WEBHOOK MESSAGES (POST) ───────────────────────────────────────────
router.post('/message', async (req: Request, res: Response) => {
  try {
    // Always acknowledge immediately — Meta expects 200 within 5s
    res.status(200).send('OK');

    const body = req.body;

    // Validate it's a WhatsApp message event
    if (body?.object !== 'whatsapp_business_account') return;

    const entry = body?.entry?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value;
    const messages = value?.messages;

    if (!messages?.length) return; // Could be a status update, ignore

    for (const msg of messages) {
      // Only handle text messages
      if (msg.type !== 'text') continue;

      const fromNumber = msg.from; // e.g. "919876543210" (no +)
      const text: string = msg.text?.body ?? '';

      if (!text) continue;

      const from = fromNumber.startsWith('+') ? fromNumber : `+${fromNumber}`;

      await handleIncomingMessage(from, text, async (reply) => {
        await sendWhatsAppMessage(from, reply);
      });
    }
  } catch (err) {
    console.error('[Meta Webhook] Error:', err);
    // Don't re-send 500 — we already sent 200
  }
});

// ─── DEV CHAT FALLBACK (POST /webhook/dev) ───────────────────────────────────
router.post('/dev', async (req: Request, res: Response) => {
  try {
    const { message, userId } = req.body;
    if (!message) { res.status(400).json({ error: 'Missing message' }); return; }

    const fromNumber = userId || DEV_USER_NUMBER;
    let botReply = '';

    await handleIncomingMessage(fromNumber, message, async (msg) => {
      botReply = msg;
    });

    res.json({ reply: botReply });
  } catch (err) {
    console.error('[Dev Webhook] Error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

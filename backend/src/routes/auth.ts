import { Router, Request, Response } from 'express';
import { createOtp, verifyOtp, hasRecentOtp } from '../lib/otpStore';
import { signToken } from '../middleware/authenticate';
import { findOrCreateUser } from '../services/transactionService';
import { sendWhatsAppMessage } from '../lib/whatsapp';

const router = Router();

// Normalize phone: ensure it starts with +
function normalizePhone(raw: string): string {
  const digits = raw.replace(/\s+/g, '').replace(/[^\d+]/g, '');
  return digits.startsWith('+') ? digits : `+${digits}`;
}

// POST /api/auth/send-otp
router.post('/send-otp', async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;
    if (!phone || typeof phone !== 'string') {
      res.status(400).json({ error: 'Phone number is required' });
      return;
    }

    const normalized = normalizePhone(phone);
    if (normalized.length < 10) {
      res.status(400).json({ error: 'Invalid phone number' });
      return;
    }

    // Rate limit: 1 OTP per 60 seconds
    if (hasRecentOtp(normalized)) {
      res.status(429).json({ error: 'Please wait 60 seconds before requesting a new OTP' });
      return;
    }

    const otp = createOtp(normalized);

    // Send via WhatsApp
    await sendWhatsAppMessage(
      normalized,
      `🔐 Your BudgetBot OTP is: *${otp}*\n\nValid for 5 minutes. Do not share this code with anyone.`
    );

    console.log(`[Auth] OTP sent to ${normalized}`);

    res.json({
      success: true,
      message: `OTP sent to ${normalized}`,
      // In dev mode (no Meta configured), return OTP directly so you can test
      ...(process.env.NODE_ENV !== 'production' && !process.env.META_ACCESS_TOKEN
        ? { devOtp: otp }
        : {}),
    });
  } catch (err) {
    console.error('[Auth] send-otp error:', err);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

// POST /api/auth/verify-otp
router.post('/verify-otp', async (req: Request, res: Response) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      res.status(400).json({ error: 'Phone and OTP are required' });
      return;
    }

    const normalized = normalizePhone(phone);
    const result = verifyOtp(normalized, otp.toString().trim());

    if (!result.success) {
      const messages: Record<string, string> = {
        NOT_FOUND: 'No OTP found for this number. Please request a new one.',
        EXPIRED: 'OTP has expired. Please request a new one.',
        WRONG_CODE: 'Incorrect OTP. Please try again.',
        TOO_MANY_ATTEMPTS: 'Too many failed attempts. Please request a new OTP.',
      };
      res.status(401).json({ error: messages[result.reason] || 'Invalid OTP' });
      return;
    }

    // OTP valid — find or create user
    const user = await findOrCreateUser(normalized);

    // Sign JWT
    const token = signToken({ userId: user.id, phone: normalized });

    res.json({
      token,
      user: {
        id: user.id,
        phone: user.whatsappNumber,
        name: user.displayName,
      },
    });
  } catch (err) {
    console.error('[Auth] verify-otp error:', err);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// GET /api/auth/me — validate token + return current user
router.get('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const { default: jwt } = await import('jsonwebtoken');
    const token = authHeader.slice(7);
    const secret = process.env.JWT_SECRET || 'change-me-in-production';

    const decoded = jwt.verify(token, secret) as { userId: string; phone: string };
    const { default: prisma } = await import('../lib/prisma');
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

    if (!user) { res.status(404).json({ error: 'User not found' }); return; }

    res.json({
      id: user.id,
      phone: user.whatsappNumber,
      name: user.displayName,
    });
  } catch {
    res.status(401).json({ error: 'Token invalid or expired' });
  }
});

export default router;

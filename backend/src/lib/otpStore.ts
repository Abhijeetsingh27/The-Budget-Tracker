interface OtpEntry {
  code: string;
  expiresAt: Date;
  attempts: number;
}

// In-memory store: phone → OTP entry
// OTPs are short-lived (5 min) so in-memory is fine for MVP
const store = new Map<string, OtpEntry>();

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ATTEMPTS = 5;

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function createOtp(phone: string): string {
  const code = generateOtp();
  store.set(phone, {
    code,
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
    attempts: 0,
  });
  return code;
}

export type VerifyResult =
  | { success: true }
  | { success: false; reason: 'NOT_FOUND' | 'EXPIRED' | 'WRONG_CODE' | 'TOO_MANY_ATTEMPTS' };

export function verifyOtp(phone: string, code: string): VerifyResult {
  const entry = store.get(phone);

  if (!entry) return { success: false, reason: 'NOT_FOUND' };
  if (new Date() > entry.expiresAt) {
    store.delete(phone);
    return { success: false, reason: 'EXPIRED' };
  }
  if (entry.attempts >= MAX_ATTEMPTS) {
    store.delete(phone);
    return { success: false, reason: 'TOO_MANY_ATTEMPTS' };
  }

  entry.attempts++;

  if (entry.code !== code) {
    return { success: false, reason: 'WRONG_CODE' };
  }

  // Valid — consume it
  store.delete(phone);
  return { success: true };
}

export function hasRecentOtp(phone: string): boolean {
  const entry = store.get(phone);
  if (!entry) return false;
  // Don't allow re-send within 60 seconds
  const sentAt = new Date(entry.expiresAt.getTime() - OTP_TTL_MS);
  return Date.now() - sentAt.getTime() < 60_000;
}

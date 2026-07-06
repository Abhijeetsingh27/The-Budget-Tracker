export interface ParsedMessage {
  amount: number;
  type: 'income' | 'expense';
  categoryHint: string | null;
  occurredAt: Date;
}

const INCOME_WORDS = [
  'salary', 'income', 'received', 'earned', 'bonus', 'credited',
  'freelance', 'interest', 'refund', 'cashback', 'got', 'credit',
];

// Matches amounts like 100, 1000, 1,000, 1.5k, 1500.50, ₹500
const AMOUNT_REGEX = /(?:₹|rs\.?\s*)?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?:\s*k)?/i;

const DATE_WORDS: Record<string, number> = {
  today: 0,
  yesterday: -1,
  'day before': -2,
};

const FILLER_WORDS = [
  'spent', 'spend', 'on', 'for', 'rs', 'rs.', 'inr', '₹', 'today',
  'yesterday', 'just', 'about', 'around', 'approximately', 'paid',
  'bought', 'purchased', 'got', 'received', 'earned', 'salary',
  'bonus', 'income', 'credited', 'day', 'before',
];

export function parseMessage(text: string, now: Date = new Date()): ParsedMessage | null {
  const clean = text.trim().toLowerCase();

  // --- Amount extraction ---
  const amountMatch = clean.match(AMOUNT_REGEX);
  if (!amountMatch) return null;

  let amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  if (!amount || isNaN(amount) || amount <= 0) return null;

  // Handle "k" suffix (e.g., "1.5k" → 1500)
  if (/\d\s*k\b/.test(clean)) {
    amount = amount * 1000;
  }

  // --- Date detection ---
  let occurredAt = new Date(now);
  for (const [word, offsetDays] of Object.entries(DATE_WORDS)) {
    if (clean.includes(word)) {
      occurredAt = new Date(now);
      occurredAt.setDate(occurredAt.getDate() + offsetDays);
      occurredAt.setHours(0, 0, 0, 0);
      break;
    }
  }

  // Try to detect explicit date like "on 5th" or "5 june"
  const explicitDateMatch = clean.match(/\bon\s+(\d{1,2})(?:st|nd|rd|th)?\b/);
  if (explicitDateMatch) {
    const day = parseInt(explicitDateMatch[1], 10);
    if (day >= 1 && day <= 31) {
      occurredAt = new Date(now);
      occurredAt.setDate(day);
    }
  }

  // --- Income vs expense ---
  const type: 'income' | 'expense' = INCOME_WORDS.some((w) => clean.includes(w))
    ? 'income'
    : 'expense';

  // --- Category hint: strip amount + fillers ---
  const fillerPattern = new RegExp(
    `\\b(${FILLER_WORDS.map((w) => w.replace('.', '\\.')).join('|')})\\b`,
    'gi'
  );

  const categoryHint = clean
    .replace(AMOUNT_REGEX, '')
    .replace(/\d+k?\b/gi, '')
    .replace(fillerPattern, '')
    .replace(/[₹,]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim() || null;

  return {
    amount,
    type,
    categoryHint,
    occurredAt,
  };
}

// Special commands the bot understands
export type SpecialCommand = 'SUMMARY' | 'HELP' | 'REPORT' | 'HISTORY';

export function parseCommand(text: string): SpecialCommand | null {
  const clean = text.trim().toLowerCase();
  if (clean === 'summary' || clean === 'this month') return 'SUMMARY';
  if (clean === 'help' || clean === '?' || clean === 'commands') return 'HELP';
  if (clean === 'report' || clean === 'breakdown') return 'REPORT';
  if (clean === 'history' || clean === 'transactions') return 'HISTORY';
  return null;
}

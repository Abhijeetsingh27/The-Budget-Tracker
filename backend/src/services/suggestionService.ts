import { getGeminiModel, isGeminiConfigured } from '../lib/gemini';
import {
  getByCategory,
  getSummary,
  startOfMonth,
  endOfMonth,
} from './dashboardService';

function pctChange(current: number, previous: number): number {
  if (previous === 0) return 100;
  return Math.round(((current - previous) / previous) * 100);
}

export async function getSuggestions(userId: string): Promise<string[]> {
  const thisMonthFrom = startOfMonth(0);
  const thisMonthTo = endOfMonth(0);
  const lastMonthFrom = startOfMonth(-1);
  const lastMonthTo = endOfMonth(-1);

  const [thisMonth, lastMonth, summary, lastSummary] = await Promise.all([
    getByCategory(userId, thisMonthFrom, thisMonthTo),
    getByCategory(userId, lastMonthFrom, lastMonthTo),
    getSummary(userId, thisMonthFrom, thisMonthTo),
    getSummary(userId, lastMonthFrom, lastMonthTo),
  ]);

  // Build a structured data snapshot to pass to Gemini
  const spendingSnapshot = {
    thisMonth: {
      income: summary.income,
      expense: summary.expense,
      net: summary.net,
      savingsRate: (summary.savingsRate * 100).toFixed(1) + '%',
      transactionCount: summary.txCount,
      byCategory: thisMonth.map((c) => ({
        category: c.categoryName,
        amount: c.amount,
        count: c.count,
      })),
    },
    lastMonth: {
      income: lastSummary.income,
      expense: lastSummary.expense,
      net: lastSummary.net,
      savingsRate: (lastSummary.savingsRate * 100).toFixed(1) + '%',
      byCategory: lastMonth.map((c) => ({
        category: c.categoryName,
        amount: c.amount,
      })),
    },
    momChanges: thisMonth.map((cat) => {
      const prior = lastMonth.find((c) => c.categoryId === cat.categoryId);
      return {
        category: cat.categoryName,
        thisMonth: cat.amount,
        lastMonth: prior?.amount ?? 0,
        changePercent: prior ? pctChange(cat.amount, prior.amount) : null,
      };
    }),
  };

  if (!isGeminiConfigured()) {
    return getFallbackSuggestions(summary, thisMonth, lastMonth, lastSummary);
  }

  const model = getGeminiModel();
  if (!model) {
    return getFallbackSuggestions(summary, thisMonth, lastMonth, lastSummary);
  }

  const prompt = `You are a sharp, friendly personal finance advisor for an Indian user.

Here is their spending data for this month vs last month (amounts in INR ₹):
${JSON.stringify(spendingSnapshot, null, 2)}

Generate 3 to 5 highly specific, actionable financial suggestions based on this data.
- Reference actual numbers and category names from the data.
- Use Indian context (mention SIP, FD, UPI, etc. where relevant).
- Be concise — max 2 sentences per suggestion.
- Start each suggestion with a relevant emoji.
- If savings rate is good (>25%), include one positive reinforcement tip.
- If there are no transactions, say so and suggest they start logging.

Reply with ONLY a JSON array of strings. No markdown, no explanation outside the array.
Example: ["💡 suggestion one", "📈 suggestion two"]`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const cleaned = text.replace(/```json|```/g, '').trim();
    const suggestions = JSON.parse(cleaned) as string[];

    if (!Array.isArray(suggestions) || suggestions.length === 0) {
      return getFallbackSuggestions(summary, thisMonth, lastMonth, lastSummary);
    }

    return suggestions;
  } catch (err) {
    console.error('[Suggestions] Gemini error:', err);
    return getFallbackSuggestions(summary, thisMonth, lastMonth, lastSummary);
  }
}

// Fallback if Gemini isn't configured or fails
function getFallbackSuggestions(
  summary: { income: number; expense: number; net: number; savingsRate: number },
  thisMonth: Array<{ categoryName: string; amount: number; categoryId: number | null }>,
  lastMonth: Array<{ categoryName: string; amount: number; categoryId: number | null }>,
  lastSummary: { expense: number }
): string[] {
  const suggestions: string[] = [];

  if (summary.income > 0 && summary.savingsRate < 0.2) {
    const saveAmt = (summary.income * 0.2 - summary.net).toFixed(0);
    suggestions.push(
      `💰 Your savings rate is ${(summary.savingsRate * 100).toFixed(1)}% — below the recommended 20%. You need to save ₹${saveAmt} more this month to hit the target.`
    );
  }

  if (summary.net < 0) {
    suggestions.push(
      `⚠️ You're spending ₹${Math.abs(summary.net).toFixed(0)} more than you earn this month. Review your top categories to find cuts.`
    );
  }

  for (const cat of thisMonth) {
    const prior = lastMonth.find((c) => c.categoryId === cat.categoryId);
    if (prior && cat.amount > prior.amount * 1.2) {
      const pct = pctChange(cat.amount, prior.amount);
      suggestions.push(
        `📈 Your ${cat.categoryName} spend is up ${pct}% vs last month (₹${cat.amount.toFixed(0)} vs ₹${prior.amount.toFixed(0)}). Consider setting a monthly cap.`
      );
    }
  }

  if (lastSummary.expense > 0) {
    const totalChange = pctChange(summary.expense, lastSummary.expense);
    if (totalChange > 15) {
      suggestions.push(
        `📊 Total spending is up ${totalChange}% from last month. Review recent transactions to identify the driver.`
      );
    }
  }

  if (summary.savingsRate >= 0.3 && summary.income > 0) {
    suggestions.push(
      `🎉 You're saving ${(summary.savingsRate * 100).toFixed(1)}% of your income this month. Consider putting the surplus in a SIP or FD for compounding returns.`
    );
  }

  if (suggestions.length === 0) {
    suggestions.push('✨ Keep logging transactions to get personalised AI suggestions!');
  }

  return suggestions;
}

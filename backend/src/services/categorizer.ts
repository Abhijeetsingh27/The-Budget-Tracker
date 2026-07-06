import { getGeminiModel, isGeminiConfigured } from '../lib/gemini';
import prisma from '../lib/prisma';

export interface CategorizationResult {
  categoryId: number;
  categoryName: string;
  confidence: number;
}

// Simple in-memory cache to avoid repeated Gemini calls for identical inputs
const cache = new Map<string, CategorizationResult>();

export async function categorize(
  hint: string | null,
  type: 'income' | 'expense'
): Promise<CategorizationResult> {
  const categories = await prisma.category.findMany();
  const otherCat = categories.find((c) => c.name === 'Other')!;
  const incomeCat = categories.find((c) => c.name === 'Income')!;

  // Income always maps to Income category
  if (type === 'income') {
    return { categoryId: incomeCat.id, categoryName: incomeCat.name, confidence: 0.97 };
  }

  if (!hint || hint.trim().length === 0) {
    return { categoryId: otherCat.id, categoryName: otherCat.name, confidence: 0.3 };
  }

  const cacheKey = `${hint.toLowerCase().trim()}:${type}`;
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey)!;
  }

  // Only expense categories in the prompt
  const expenseCategories = categories
    .filter((c) => c.type === 'expense')
    .map((c) => c.name);

  if (!isGeminiConfigured()) {
    console.warn('[Categorizer] Gemini not configured, returning Other');
    return { categoryId: otherCat.id, categoryName: otherCat.name, confidence: 0.3 };
  }

  const model = getGeminiModel();
  if (!model) {
    return { categoryId: otherCat.id, categoryName: otherCat.name, confidence: 0.3 };
  }

  const prompt = `You are a personal finance categorizer for Indian users.

Given a transaction description, classify it into exactly ONE of these categories:
${expenseCategories.join(', ')}

Transaction description: "${hint}"
Transaction type: ${type}

Rules:
- Reply with ONLY a valid JSON object, no markdown, no explanation.
- The "category" field must be one of the exact category names listed above.
- The "confidence" field must be a number between 0.0 and 1.0.
- Consider Indian context: Swiggy/Zomato = Food, Ola/Uber/auto = Travel, Blinkit/BigBasket = Food, etc.

Example response: {"category": "Food", "confidence": 0.95}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();

    // Strip markdown code fences if present
    const cleaned = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned) as { category: string; confidence: number };

    const matchedCat = categories.find(
      (c) => c.name.toLowerCase() === parsed.category.toLowerCase()
    );

    if (!matchedCat) {
      return { categoryId: otherCat.id, categoryName: otherCat.name, confidence: 0.3 };
    }

    const result2: CategorizationResult = {
      categoryId: matchedCat.id,
      categoryName: matchedCat.name,
      confidence: Math.min(Math.max(parsed.confidence, 0), 1),
    };

    // Cache for 1 hour (clear on restart)
    cache.set(cacheKey, result2);
    return result2;
  } catch (err) {
    console.error('[Categorizer] Gemini error:', err);
    return { categoryId: otherCat.id, categoryName: otherCat.name, confidence: 0.3 };
  }
}

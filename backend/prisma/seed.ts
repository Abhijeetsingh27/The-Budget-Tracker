import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const categories = [
  {
    name: 'Food',
    type: 'expense' as const,
    keywords: ['food', 'dining', 'lunch', 'dinner', 'breakfast', 'swiggy', 'zomato', 'groceries', 'grocery', 'restaurant', 'cafe', 'chai', 'coffee', 'snack', 'eat', 'meal'],
  },
  {
    name: 'Travel',
    type: 'expense' as const,
    keywords: ['travel', 'uber', 'ola', 'auto', 'taxi', 'cab', 'flight', 'train', 'bus', 'fuel', 'petrol', 'diesel', 'metro', 'rapido', 'bike', 'commute', 'ticket'],
  },
  {
    name: 'Shopping',
    type: 'expense' as const,
    keywords: ['shopping', 'amazon', 'flipkart', 'clothes', 'clothing', 'myntra', 'meesho', 'shoes', 'bag', 'electronics', 'gadget', 'purchase', 'bought'],
  },
  {
    name: 'Utilities',
    type: 'expense' as const,
    keywords: ['electricity', 'wifi', 'internet', 'water', 'rent', 'gas bill', 'mobile', 'recharge', 'dth', 'broadband', 'bill', 'maintenance', 'society'],
  },
  {
    name: 'Finance',
    type: 'expense' as const,
    keywords: ['emi', 'loan', 'insurance', 'investment', 'sip', 'mutual fund', 'premium', 'credit card', 'debt', 'payment'],
  },
  {
    name: 'Leisure',
    type: 'expense' as const,
    keywords: ['movie', 'netflix', 'prime', 'hotstar', 'game', 'gaming', 'party', 'concert', 'event', 'entertainment', 'pub', 'bar', 'outing', 'fun', 'spotify'],
  },
  {
    name: 'Health',
    type: 'expense' as const,
    keywords: ['doctor', 'medicine', 'pharmacy', 'hospital', 'clinic', 'gym', 'health', 'medical', 'chemist', 'dentist', 'yoga'],
  },
  {
    name: 'Income',
    type: 'income' as const,
    keywords: ['salary', 'income', 'received', 'earned', 'bonus', 'credited', 'freelance', 'interest', 'refund', 'cashback', 'dividend', 'stipend', 'payment received'],
  },
  {
    name: 'Other',
    type: 'expense' as const,
    keywords: [],
  },
];

async function main() {
  console.log('🌱 Seeding database...');

  // Upsert categories
  for (const cat of categories) {
    await prisma.category.upsert({
      where: { name: cat.name },
      update: { keywords: cat.keywords },
      create: cat,
    });
  }
  console.log(`✅ Seeded ${categories.length} categories`);

  // Create default dev user if DEV_USER_WHATSAPP is set
  const devNumber = process.env.DEV_USER_WHATSAPP || '+919999999999';
  const devName = process.env.DEV_USER_NAME || 'Dev User';

  const user = await prisma.user.upsert({
    where: { whatsappNumber: devNumber },
    update: {},
    create: {
      whatsappNumber: devNumber,
      displayName: devName,
    },
  });
  console.log(`✅ Dev user ready: ${user.displayName} (${user.whatsappNumber})`);

  // Seed some sample transactions for the dashboard to look good
  const foodCat = await prisma.category.findUnique({ where: { name: 'Food' } });
  const travelCat = await prisma.category.findUnique({ where: { name: 'Travel' } });
  const leisureCat = await prisma.category.findUnique({ where: { name: 'Leisure' } });
  const incomeCat = await prisma.category.findUnique({ where: { name: 'Income' } });
  const shoppingCat = await prisma.category.findUnique({ where: { name: 'Shopping' } });
  const utilitiesCat = await prisma.category.findUnique({ where: { name: 'Utilities' } });

  const now = new Date();
  const sampleTransactions = [
    // Income this month
    { amount: 75000, type: 'income' as const, categoryId: incomeCat!.id, note: 'Monthly salary', daysAgo: 3 },
    { amount: 5000, type: 'income' as const, categoryId: incomeCat!.id, note: 'Freelance project', daysAgo: 10 },
    // Expenses this month
    { amount: 850, type: 'expense' as const, categoryId: foodCat!.id, note: 'Swiggy orders', daysAgo: 1 },
    { amount: 420, type: 'expense' as const, categoryId: foodCat!.id, note: 'Grocery shopping', daysAgo: 2 },
    { amount: 320, type: 'expense' as const, categoryId: travelCat!.id, note: 'Uber rides', daysAgo: 2 },
    { amount: 1500, type: 'expense' as const, categoryId: shoppingCat!.id, note: 'Amazon purchase', daysAgo: 4 },
    { amount: 599, type: 'expense' as const, categoryId: leisureCat!.id, note: 'Netflix subscription', daysAgo: 5 },
    { amount: 800, type: 'expense' as const, categoryId: utilitiesCat!.id, note: 'Electricity bill', daysAgo: 7 },
    { amount: 650, type: 'expense' as const, categoryId: foodCat!.id, note: 'Restaurant dining', daysAgo: 8 },
    { amount: 180, type: 'expense' as const, categoryId: travelCat!.id, note: 'Metro card recharge', daysAgo: 9 },
    { amount: 2500, type: 'expense' as const, categoryId: shoppingCat!.id, note: 'Clothes from Myntra', daysAgo: 11 },
    { amount: 350, type: 'expense' as const, categoryId: foodCat!.id, note: 'Office lunch', daysAgo: 12 },
    { amount: 1200, type: 'expense' as const, categoryId: utilitiesCat!.id, note: 'Mobile recharge', daysAgo: 14 },
    { amount: 450, type: 'expense' as const, categoryId: leisureCat!.id, note: 'Movie tickets', daysAgo: 15 },
    // Last month
    { amount: 75000, type: 'income' as const, categoryId: incomeCat!.id, note: 'Monthly salary', daysAgo: 33 },
    { amount: 1200, type: 'expense' as const, categoryId: foodCat!.id, note: 'Zomato orders', daysAgo: 32 },
    { amount: 500, type: 'expense' as const, categoryId: travelCat!.id, note: 'Cab rides', daysAgo: 31 },
    { amount: 3000, type: 'expense' as const, categoryId: shoppingCat!.id, note: 'Shopping', daysAgo: 30 },
    { amount: 800, type: 'expense' as const, categoryId: leisureCat!.id, note: 'Concert tickets', daysAgo: 28 },
    { amount: 900, type: 'expense' as const, categoryId: utilitiesCat!.id, note: 'Bills', daysAgo: 25 },
  ];

  let seeded = 0;
  for (const tx of sampleTransactions) {
    const occurredAt = new Date(now);
    occurredAt.setDate(occurredAt.getDate() - tx.daysAgo);
    await prisma.transaction.create({
      data: {
        userId: user.id,
        amount: tx.amount,
        type: tx.type,
        categoryId: tx.categoryId,
        note: tx.note,
        rawMessage: tx.note,
        parsedConfidence: 0.95,
        occurredAt,
      },
    });
    seeded++;
  }
  console.log(`✅ Seeded ${seeded} sample transactions`);

  console.log('\n🎉 Seed complete! Run the backend and start tracking.');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

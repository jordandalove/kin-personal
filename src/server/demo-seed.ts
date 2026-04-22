import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type TxTemplate = {
  categoryName: string;
  descriptions: string[];
  min: number;
  max: number;
  perMonth: [number, number]; // [minCount, maxCount]
  type: "INCOME" | "EXPENSE";
};

const TEMPLATES: TxTemplate[] = [
  // Income
  { categoryName: "Salary", descriptions: ["Monthly paycheck"], min: 4200, max: 4500, perMonth: [1, 1], type: "INCOME" },
  { categoryName: "Salary", descriptions: ["Partner paycheck"], min: 3800, max: 4100, perMonth: [1, 1], type: "INCOME" },
  { categoryName: "Other Income", descriptions: ["Freelance", "Tax refund", "Side project"], min: 80, max: 600, perMonth: [0, 2], type: "INCOME" },

  // Expenses — recurring
  { categoryName: "Housing", descriptions: ["Rent"], min: 2200, max: 2200, perMonth: [1, 1], type: "EXPENSE" },
  { categoryName: "Utilities", descriptions: ["Electric bill", "Water", "Internet"], min: 45, max: 140, perMonth: [3, 3], type: "EXPENSE" },
  { categoryName: "Subscriptions", descriptions: ["Netflix", "Spotify", "Cloud storage", "Apple One"], min: 8, max: 22, perMonth: [3, 5], type: "EXPENSE" },

  // Food
  { categoryName: "Groceries", descriptions: ["Whole Foods", "Trader Joe's", "Local market", "Costco run"], min: 35, max: 185, perMonth: [4, 7], type: "EXPENSE" },
  { categoryName: "Dining", descriptions: ["Dinner out", "Pizza night", "Lunch with team", "Date night", "Brunch"], min: 14, max: 98, perMonth: [5, 10], type: "EXPENSE" },
  { categoryName: "Coffee", descriptions: ["Blue Bottle", "Neighborhood café", "Morning coffee"], min: 4, max: 12, perMonth: [6, 14], type: "EXPENSE" },

  // Transport
  { categoryName: "Transport", descriptions: ["Gas", "Uber", "Parking", "Transit pass"], min: 12, max: 78, perMonth: [3, 6], type: "EXPENSE" },

  // Lifestyle
  { categoryName: "Entertainment", descriptions: ["Movie tickets", "Concert", "Arcade", "Live music"], min: 15, max: 120, perMonth: [1, 3], type: "EXPENSE" },
  { categoryName: "Shopping", descriptions: ["Amazon", "Target", "New shoes", "Clothes"], min: 18, max: 180, perMonth: [3, 6], type: "EXPENSE" },
  { categoryName: "Health", descriptions: ["Pharmacy", "Vitamins", "Copay"], min: 10, max: 110, perMonth: [1, 3], type: "EXPENSE" },
  { categoryName: "Gym", descriptions: ["Gym membership"], min: 45, max: 55, perMonth: [1, 1], type: "EXPENSE" },
  { categoryName: "Other", descriptions: ["Gift", "Birthday present", "Donation"], min: 15, max: 120, perMonth: [0, 2], type: "EXPENSE" },
];

const BUDGET_AMOUNTS: Record<string, number> = {
  Housing: 2200,
  Groceries: 750,
  Dining: 400,
  Coffee: 90,
  Transport: 250,
  Utilities: 250,
  Entertainment: 150,
  Shopping: 400,
  Subscriptions: 75,
  Health: 150,
  Gym: 50,
  Other: 150,
};

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randFloat(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export async function seedDemoData(householdId: string) {
  const categories = await prisma.category.findMany({ where: { householdId } });
  const byName = new Map(categories.map((c) => [c.name, c]));

  const now = new Date();
  // 3 months: two past + current
  const months = [-2, -1, 0].map(
    (offset) =>
      new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1))
  );

  const transactions: Prisma.TransactionCreateManyInput[] = [];
  const currentMonth = months[months.length - 1];
  const todayDay = now.getUTCDate();

  for (const monthStart of months) {
    const isCurrent = monthStart.getTime() === currentMonth.getTime();
    const daysInMonth = new Date(
      Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0)
    ).getUTCDate();
    // For the current month, only seed up to today (avoid future-dated tx).
    const maxDay = isCurrent ? Math.min(todayDay, daysInMonth) : daysInMonth;

    for (const template of TEMPLATES) {
      const cat = byName.get(template.categoryName);
      if (!cat) continue;

      let count = randInt(template.perMonth[0], template.perMonth[1]);
      // Scale down current month proportionally to how far through we are.
      if (isCurrent && maxDay < daysInMonth) {
        count = Math.ceil((count * maxDay) / daysInMonth);
      }

      for (let i = 0; i < count; i++) {
        const day = randInt(1, maxDay);
        const amount = Math.round(randFloat(template.min, template.max) * 100) / 100;
        transactions.push({
          householdId,
          categoryId: cat.id,
          amount,
          type: template.type,
          date: new Date(
            Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth(), day)
          ),
          description: pick(template.descriptions),
        });
      }
    }
  }

  const budgets: Prisma.BudgetCreateManyInput[] = [];
  for (const [name, amount] of Object.entries(BUDGET_AMOUNTS)) {
    const cat = byName.get(name);
    if (cat) {
      budgets.push({ householdId, categoryId: cat.id, month: currentMonth, amount });
    }
  }

  await prisma.$transaction([
    prisma.transaction.createMany({ data: transactions }),
    prisma.budget.createMany({ data: budgets }),
  ]);
}

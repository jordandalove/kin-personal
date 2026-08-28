import { Router } from "express";
import { prisma } from "../db.js";
import { buildWeeklySummary, currentWeekRange } from "../weekly.js";

export const summaryRouter = Router();

summaryRouter.get("/", async (_req, res) => {
  const { start } = currentWeekRange();
  const lookback = new Date(start);
  lookback.setDate(lookback.getDate() - 7); // fetch one extra week back for cheap "last week" comparisons later

  const [budget, transactions, bills] = await Promise.all([
    prisma.weeklyBudget.findFirst({ orderBy: { effectiveFrom: "desc" } }),
    prisma.transaction.findMany({ where: { date: { gte: lookback } } }),
    prisma.bill.findMany({ include: { payments: true } }),
  ]);

  res.json(buildWeeklySummary({ weeklyBudget: budget?.amount, transactions, bills }));
});

summaryRouter.post("/budget", async (req, res) => {
  const { amount } = req.body;
  if (amount == null) return res.status(400).json({ error: "amount required" });
  const budget = await prisma.weeklyBudget.create({ data: { amount } });
  res.status(201).json(budget);
});

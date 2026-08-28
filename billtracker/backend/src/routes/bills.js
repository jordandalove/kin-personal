import { Router } from "express";
import { prisma } from "../db.js";

export const billsRouter = Router();

billsRouter.get("/", async (_req, res) => {
  const bills = await prisma.bill.findMany({
    include: { payments: true },
    orderBy: { name: "asc" },
  });
  res.json(bills);
});

billsRouter.post("/", async (req, res) => {
  const { name, amount, dueDay, dueDate, recurring, autopay, category } = req.body;
  if (!name || amount == null) {
    return res.status(400).json({ error: "name and amount are required" });
  }

  const bill = await prisma.bill.create({
    data: {
      name,
      amount,
      dueDay: dueDay ?? null,
      dueDate: dueDate ? new Date(dueDate) : null,
      recurring: recurring ?? true,
      autopay: autopay ?? false,
      category: category ?? null,
    },
  });
  res.status(201).json(bill);
});

billsRouter.patch("/:id", async (req, res) => {
  const { name, amount, dueDay, dueDate, recurring, autopay, category } = req.body;
  try {
    const bill = await prisma.bill.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(amount !== undefined && { amount }),
        ...(dueDay !== undefined && { dueDay }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(recurring !== undefined && { recurring }),
        ...(autopay !== undefined && { autopay }),
        ...(category !== undefined && { category }),
      },
    });
    res.json(bill);
  } catch {
    res.status(404).json({ error: "bill not found" });
  }
});

billsRouter.delete("/:id", async (req, res) => {
  try {
    await prisma.bill.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch {
    res.status(404).json({ error: "bill not found" });
  }
});

// Mark a bill paid for a given cycle (periodKey, e.g. "2026-08"). Idempotent per period.
billsRouter.post("/:id/pay", async (req, res) => {
  const { periodKey, amount } = req.body;
  if (!periodKey) return res.status(400).json({ error: "periodKey required" });

  const bill = await prisma.bill.findUnique({ where: { id: req.params.id } });
  if (!bill) return res.status(404).json({ error: "bill not found" });

  const payment = await prisma.billPayment.upsert({
    where: { billId_periodKey: { billId: bill.id, periodKey } },
    update: { amount: amount ?? bill.amount },
    create: { billId: bill.id, periodKey, amount: amount ?? bill.amount },
  });
  res.status(201).json(payment);
});

billsRouter.delete("/:id/pay/:periodKey", async (req, res) => {
  await prisma.billPayment.deleteMany({
    where: { billId: req.params.id, periodKey: req.params.periodKey },
  });
  res.status(204).end();
});

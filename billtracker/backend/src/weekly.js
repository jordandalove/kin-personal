// Week runs Monday -> Sunday.
export function currentWeekRange(now = new Date()) {
  const day = now.getDay(); // 0 = Sunday
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() + diffToMonday);

  const end = new Date(start);
  end.setDate(end.getDate() + 7);

  return { start, end };
}

export function periodKeyFor(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// Whether a bill's due date falls within [start, end). For recurring bills we only
// track a day-of-month, so we check it against every day in the range (handles
// month-end wraparound, e.g. dueDay 31 in a 30-day month never matches, which is
// an acceptable simplification for v1).
export function billDueDateInRange(bill, start, end) {
  if (!bill.recurring) {
    return bill.dueDate && bill.dueDate >= start && bill.dueDate < end;
  }
  if (bill.dueDay == null) return false;

  for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
    if (d.getDate() === bill.dueDay) return true;
  }
  return false;
}

const TRANSFER_CATEGORIES = new Set(["TRANSFER_IN", "TRANSFER_OUT", "LOAN_PAYMENTS"]);

export function buildWeeklySummary({ weeklyBudget, transactions, bills, now = new Date() }) {
  const { start, end } = currentWeekRange(now);
  const periodKey = periodKeyFor(now);

  const spentThisWeek = transactions
    .filter((t) => t.date >= start && t.date < end && t.amount > 0)
    .filter((t) => !TRANSFER_CATEGORIES.has(t.category))
    .reduce((sum, t) => sum + t.amount, 0);

  const billsDueThisWeek = bills.filter((b) => billDueDateInRange(b, start, end));
  const unpaidBillsDueThisWeek = billsDueThisWeek.filter(
    (b) => !b.payments.some((p) => p.periodKey === periodKey)
  );
  const dueThisWeekTotal = unpaidBillsDueThisWeek.reduce((sum, b) => sum + b.amount, 0);

  const budget = weeklyBudget ?? 0;
  const leftover = budget - spentThisWeek - dueThisWeekTotal;

  return {
    weekStart: start.toISOString(),
    weekEnd: end.toISOString(),
    weeklyBudget: budget,
    spentThisWeek: round2(spentThisWeek),
    billsDueThisWeek: unpaidBillsDueThisWeek.map((b) => ({
      id: b.id,
      name: b.name,
      amount: b.amount,
    })),
    billsDueTotal: round2(dueThisWeekTotal),
    leftoverThisWeek: round2(leftover),
  };
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

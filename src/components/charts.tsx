"use client";

import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { formatCurrency } from "@/lib/money";

const FALLBACK_COLORS = [
  "#C85A3C",
  "#8BA583",
  "#E8A07A",
  "#556B48",
  "#F5E6C8",
  "#2A1F18",
];

/**
 * Watch the `.dark` class on <html> so Recharts re-renders with themed colors.
 * Recharts props don't accept CSS `var()`, so we re-render via state.
 */
function useIsDark(): boolean {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const read = () =>
      setIsDark(document.documentElement.classList.contains("dark"));
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => obs.disconnect();
  }, []);
  return isDark;
}

function chartColors(isDark: boolean) {
  return {
    text: isDark ? "#f5e6c8" : "#2A1F18",
    grid: isDark ? "rgba(245,230,200,0.08)" : "rgba(42,31,24,0.08)",
    axis: isDark ? "rgba(245,230,200,0.15)" : "rgba(42,31,24,0.12)",
    tooltipBg: isDark ? "#1f1812" : "#ffffff",
    tooltipBorder: isDark
      ? "1px solid rgba(245,230,200,0.15)"
      : "1px solid rgba(42,31,24,0.12)",
    cursor: isDark ? "rgba(42,31,24,0.4)" : "rgba(245,230,200,0.4)",
  };
}

type Slice = { name: string; amount: number; color: string | null };

export function SpendingPie({
  data,
  centerLabel,
  centerAmount,
}: {
  data: Slice[];
  /** Caption above the big amount in the donut hole. */
  centerLabel?: string;
  /** When provided, replaces the auto-summed total (e.g. so a caller can
   *  show a different aggregate from what the pie itself adds up to). */
  centerAmount?: number;
}) {
  const isDark = useIsDark();
  const c = chartColors(isDark);

  if (data.length === 0) {
    return (
      <EmptyChart message="No expenses this month yet. Add one to see the breakdown." />
    );
  }

  const total =
    centerAmount ?? data.reduce((sum, s) => sum + s.amount, 0);

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={data}
            dataKey="amount"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={92}
            outerRadius={110}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry, i) => (
              <Cell
                key={entry.name}
                fill={entry.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => formatCurrency(Number(value ?? 0))}
            contentStyle={{
              borderRadius: 12,
              border: c.tooltipBorder,
              background: c.tooltipBg,
              color: c.text,
              fontFamily: "var(--font-sans)",
              fontSize: 13,
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      {centerLabel && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/50">
            {centerLabel}
          </p>
          <p className="font-display mt-1 text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {formatCurrency(total)}
          </p>
        </div>
      )}
    </div>
  );
}

export function IncomeVsExpense({
  income,
  expenses,
}: {
  income: number;
  expenses: number;
}) {
  const isDark = useIsDark();
  const c = chartColors(isDark);

  if (income === 0 && expenses === 0) {
    return <EmptyChart message="No activity this month yet." />;
  }
  const data = [
    { name: "Income", value: income, fill: "#8BA583" },
    { name: "Expenses", value: expenses, fill: "#C85A3C" },
  ];

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={c.grid} />
        <XAxis
          dataKey="name"
          tick={{ fill: c.text, fontSize: 12, fontFamily: "var(--font-sans)" }}
          axisLine={{ stroke: c.axis }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: c.text, fontSize: 11, fontFamily: "var(--font-sans)" }}
          axisLine={{ stroke: c.axis }}
          tickLine={false}
          tickFormatter={(v) =>
            Number(v) >= 1000 ? `$${(Number(v) / 1000).toFixed(0)}k` : `$${v}`
          }
        />
        <Tooltip
          formatter={(value) => formatCurrency(Number(value ?? 0))}
          cursor={{ fill: c.cursor }}
          contentStyle={{
            borderRadius: 12,
            border: c.tooltipBorder,
            background: c.tooltipBg,
            color: c.text,
            fontFamily: "var(--font-sans)",
            fontSize: 13,
          }}
        />
        <Bar dataKey="value" radius={[12, 12, 4, 4]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-65 items-center justify-center rounded-2xl border border-dashed border-foreground/15 text-center text-sm text-foreground/50">
      {message}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { formatCurrency } from "@/lib/money";
import type { TrendBucket } from "@/server/queries/insights";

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

export function InsightsTrendChart({ data }: { data: TrendBucket[] }) {
  const isDark = useIsDark();
  const text = isDark ? "#f5e6c8" : "#2A1F18";
  const grid = isDark ? "rgba(245,230,200,0.08)" : "rgba(42,31,24,0.08)";
  const axis = isDark ? "rgba(245,230,200,0.15)" : "rgba(42,31,24,0.12)";
  const tooltipBg = isDark ? "#1f1812" : "#ffffff";
  const tooltipBorder = isDark
    ? "1px solid rgba(245,230,200,0.15)"
    : "1px solid rgba(42,31,24,0.12)";

  const hasAny = data.some((b) => b.income > 0 || b.expenses > 0);
  if (!hasAny) {
    return (
      <div className="flex h-65 items-center justify-center rounded-2xl border border-dashed border-foreground/15 text-center text-sm text-foreground/50">
        No activity in this range yet.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fill: text, fontSize: 11, fontFamily: "var(--font-sans)" }}
          axisLine={{ stroke: axis }}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: text, fontSize: 10, fontFamily: "var(--font-sans)" }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) =>
            Number(v) >= 1000 ? `$${(Number(v) / 1000).toFixed(0)}k` : `$${v}`
          }
          width={40}
        />
        <Tooltip
          formatter={(value, name) => [formatCurrency(Number(value ?? 0)), name]}
          cursor={{ fill: isDark ? "rgba(42,31,24,0.4)" : "rgba(245,230,200,0.4)" }}
          contentStyle={{
            borderRadius: 12,
            border: tooltipBorder,
            background: tooltipBg,
            color: text,
            fontFamily: "var(--font-sans)",
            fontSize: 13,
          }}
        />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{
            fontSize: 12,
            fontFamily: "var(--font-sans)",
            color: text,
            paddingTop: 8,
          }}
        />
        <Bar dataKey="income" name="Income" fill="#8BA583" radius={[6, 6, 0, 0]} />
        <Bar
          dataKey="expenses"
          name="Expenses"
          fill="#C85A3C"
          radius={[6, 6, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

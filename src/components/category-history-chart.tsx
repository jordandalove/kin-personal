"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatCurrency } from "@/lib/money";
import type { CategoryHistoryPoint } from "@/server/queries/category-detail";

/** Match the charts in dashboard — watch .dark on <html>. */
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

export function CategoryHistoryChart({
  data,
  accentColor,
}: {
  data: CategoryHistoryPoint[];
  accentColor?: string | null;
}) {
  const isDark = useIsDark();
  const brand = accentColor || "#C85A3C";
  const dim = isDark ? `${brand}66` : `${brand}88`; // faded for non-current months

  const hasAny = data.some((d) => d.amount > 0);
  if (!hasAny) {
    return (
      <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-foreground/15 text-center text-sm text-foreground/50">
        No activity in this category yet.
      </div>
    );
  }

  const text = isDark ? "#f5e6c8" : "#2A1F18";
  const grid = isDark ? "rgba(245,230,200,0.08)" : "rgba(42,31,24,0.08)";
  const axis = isDark ? "rgba(245,230,200,0.15)" : "rgba(42,31,24,0.12)";
  const tooltipBg = isDark ? "#1f1812" : "#ffffff";
  const tooltipBorder = isDark
    ? "1px solid rgba(245,230,200,0.15)"
    : "1px solid rgba(42,31,24,0.12)";

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart
        data={data}
        margin={{ top: 20, right: 10, left: 10, bottom: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fill: text, fontSize: 11, fontFamily: "var(--font-sans)" }}
          axisLine={{ stroke: axis }}
          tickLine={false}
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
          formatter={(value) => formatCurrency(Number(value ?? 0))}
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
        <Bar dataKey="amount" radius={[8, 8, 4, 4]}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.isCurrent ? brand : dim} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { formatCurrency } from "@/lib/money";

const SIZE = 96;
const STROKE = 6;
const RADIUS = (SIZE - STROKE) / 2; // 45
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export type CategoryRingData = {
  categoryId: string;
  name: string;
  icon: string | null;
  color: string | null;
  budget: number;
  spent: number;
};

export function CategoryRing({ data }: { data: CategoryRingData }) {
  const pct = data.budget > 0 ? data.spent / data.budget : 0;
  const clamped = Math.min(pct, 1);
  const progress = CIRCUMFERENCE * clamped;
  const remaining = CIRCUMFERENCE - progress;

  const ringColor =
    pct >= 1 ? "#C85A3C" : pct >= 0.8 ? "#E8A07A" : "#8BA583";

  const accent = data.color ?? "#2A1F18";

  return (
    <Link
      href={`/categories/${data.categoryId}`}
      className="group flex flex-col items-center gap-2 rounded-2xl p-2 transition-all hover:bg-hover/40 active:scale-95"
    >
      <div className="relative">
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="-rotate-90"
          aria-hidden
        >
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth={STROKE}
          />
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={ringColor}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={remaining}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>
        <span
          className="absolute inset-0 flex items-center justify-center"
          style={{ color: accent }}
          aria-hidden
        >
          <CategoryIcon name={data.icon} size={26} />
        </span>
      </div>
      <div className="text-center">
        <p className="truncate text-xs font-semibold text-foreground">
          {data.name}
        </p>
        <p className="text-[10px] text-foreground/50">
          {formatCurrency(data.spent)} / {formatCurrency(data.budget)}
        </p>
      </div>
    </Link>
  );
}

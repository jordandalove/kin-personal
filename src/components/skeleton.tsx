/**
 * Lightweight skeleton primitives. Subtle pulse via Tailwind's `animate-pulse`,
 * uses theme-aware foreground color so it adapts to light/dark.
 */

export function Skeleton({
  className = "",
  rounded = "rounded-lg",
}: {
  className?: string;
  rounded?: string;
}) {
  return (
    <div
      className={`animate-pulse bg-foreground/10 ${rounded} ${className} motion-reduce:animate-none`}
    />
  );
}

export function SkeletonCircle({ size = 40 }: { size?: number }) {
  return (
    <div
      className="shrink-0 animate-pulse rounded-full bg-foreground/10 motion-reduce:animate-none"
      style={{ width: size, height: size }}
    />
  );
}

export function SkeletonText({
  lines = 1,
  width = "100%",
}: {
  lines?: number;
  width?: string;
}) {
  return (
    <div className="space-y-1.5">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-3.5 animate-pulse rounded bg-foreground/10 motion-reduce:animate-none"
          style={{ width: i === lines - 1 ? "70%" : width }}
        />
      ))}
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
      <SkeletonCircle size={40} />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-2.5 w-1/3" />
      </div>
      <Skeleton className="h-4 w-16" />
    </div>
  );
}

export function SkeletonCard({
  className = "",
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur ${className}`}
    >
      {children}
    </div>
  );
}

export function SkeletonStatCard() {
  return (
    <SkeletonCard>
      <Skeleton className="h-3 w-20" rounded="rounded" />
      <Skeleton className="mt-3 h-8 w-32" />
    </SkeletonCard>
  );
}

export function SkeletonChartCard() {
  return (
    <SkeletonCard>
      <Skeleton className="mb-4 h-5 w-40" rounded="rounded" />
      <Skeleton className="h-65 w-full" rounded="rounded-2xl" />
    </SkeletonCard>
  );
}

export function SkeletonHeader() {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-2">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-3 w-64" />
      </div>
      <Skeleton className="h-10 w-32" rounded="rounded-full" />
    </header>
  );
}

export function SkeletonList({ rows = 5 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-foreground/10 overflow-hidden rounded-3xl border border-foreground/10 bg-surface/80 backdrop-blur">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i}>
          <SkeletonRow />
        </li>
      ))}
    </ul>
  );
}

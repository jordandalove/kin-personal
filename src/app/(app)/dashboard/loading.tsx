import {
  SkeletonHeader,
  SkeletonStatCard,
  SkeletonChartCard,
  SkeletonCard,
  SkeletonList,
} from "@/components/skeleton";

export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <SkeletonHeader />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </section>

      <SkeletonCard>
        <div className="mb-4 h-5 w-40 animate-pulse rounded bg-foreground/10 motion-reduce:animate-none" />
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="flex flex-col items-center gap-2 p-2"
            >
              <div className="h-24 w-24 animate-pulse rounded-full bg-foreground/10 motion-reduce:animate-none" />
              <div className="h-3 w-16 animate-pulse rounded bg-foreground/10 motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      </SkeletonCard>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SkeletonChartCard />
        <SkeletonChartCard />
      </section>

      <SkeletonCard>
        <div className="mb-4 h-5 w-32 animate-pulse rounded bg-foreground/10 motion-reduce:animate-none" />
        <SkeletonList rows={4} />
      </SkeletonCard>
    </div>
  );
}

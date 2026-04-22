import {
  SkeletonHeader,
  SkeletonStatCard,
  SkeletonChartCard,
  SkeletonCard,
  SkeletonList,
  Skeleton,
} from "@/components/skeleton";

export default function InsightsLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <SkeletonHeader />
      <SkeletonChartCard />
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </section>
      <SkeletonCard>
        <Skeleton className="mb-4 h-5 w-56" />
        <SkeletonList rows={6} />
      </SkeletonCard>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SkeletonCard>
          <Skeleton className="mb-4 h-5 w-32" />
          <SkeletonList rows={5} />
        </SkeletonCard>
        <SkeletonCard>
          <Skeleton className="mb-4 h-5 w-40" />
          <SkeletonList rows={5} />
        </SkeletonCard>
      </div>
    </div>
  );
}

import {
  SkeletonHeader,
  SkeletonCard,
  SkeletonList,
  Skeleton,
} from "@/components/skeleton";

export default function TransactionsLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <SkeletonHeader />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-9 w-44" rounded="rounded-full" />
        <Skeleton className="h-9 w-24" rounded="rounded-full" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <SkeletonCard key={i} className="p-5">
            <Skeleton className="mb-4 h-5 w-32" />
            <SkeletonList rows={4} />
          </SkeletonCard>
        ))}
      </div>
    </div>
  );
}

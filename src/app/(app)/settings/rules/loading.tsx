import { Skeleton, SkeletonCard } from "@/components/skeleton";

export default function RulesLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-10 w-10" rounded="rounded-xl" />
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-10 w-10" rounded="rounded-xl" />
      </div>
      <Skeleton className="h-3 w-full" />
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <SkeletonCard key={i} className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-64" />
              </div>
              <div className="flex gap-1">
                <Skeleton className="h-7 w-12" rounded="rounded-full" />
                <Skeleton className="h-7 w-16" rounded="rounded-full" />
                <Skeleton className="h-7 w-14" rounded="rounded-full" />
              </div>
            </div>
          </SkeletonCard>
        ))}
      </div>
    </div>
  );
}

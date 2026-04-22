import {
  SkeletonHeader,
  SkeletonCard,
  Skeleton,
} from "@/components/skeleton";

export default function BudgetsLoading() {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <SkeletonHeader />

      <SkeletonCard>
        <Skeleton className="h-3 w-20" />
        <Skeleton className="mt-2 h-8 w-48" />
        <Skeleton className="mt-4 h-2 w-full" rounded="rounded-full" />
        <div className="mt-5 border-t border-foreground/10 pt-4">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="mt-1 h-4 w-2/3" />
          <Skeleton className="mt-3 h-1.5 w-full" rounded="rounded-full" />
        </div>
      </SkeletonCard>

      <section className="space-y-3">
        <Skeleton className="mb-4 h-5 w-44" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-foreground/10 bg-surface/80 p-5 backdrop-blur"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-full bg-foreground/10 motion-reduce:animate-none" />
                <div className="space-y-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-2.5 w-44" />
                </div>
              </div>
              <Skeleton className="h-9 w-32" rounded="rounded-xl" />
            </div>
            <Skeleton className="mt-4 h-2 w-full" rounded="rounded-full" />
          </div>
        ))}
      </section>
    </div>
  );
}

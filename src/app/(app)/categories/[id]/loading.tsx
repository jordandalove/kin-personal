import {
  Skeleton,
  SkeletonCard,
  SkeletonList,
  SkeletonCircle,
} from "@/components/skeleton";

export default function CategoryDetailLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex items-center justify-between gap-3">
        <Skeleton className="h-10 w-10" rounded="rounded-xl" />
        <div className="flex items-center gap-2">
          <SkeletonCircle size={36} />
          <Skeleton className="h-6 w-32" />
        </div>
        <Skeleton className="h-10 w-10" rounded="rounded-xl" />
      </header>

      <SkeletonCard className="p-5 sm:p-6">
        <Skeleton className="mb-3 h-5 w-44" />
        <Skeleton className="h-50 w-full" rounded="rounded-2xl" />
      </SkeletonCard>

      <SkeletonCard className="p-5 sm:p-6">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="mt-2 h-8 w-44" />
        <Skeleton className="mt-2 h-3 w-56" />
      </SkeletonCard>

      <section>
        <Skeleton className="mb-3 h-5 w-32" />
        <SkeletonList rows={4} />
      </section>
    </div>
  );
}

import { Skeleton, SkeletonCard, SkeletonList } from "@/components/skeleton";

export default function AccountsLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-10 w-10" rounded="rounded-xl" />
        <Skeleton className="h-7 w-48" />
        <div className="w-10" />
      </div>

      <SkeletonCard>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-3 w-56" />
          </div>
          <Skeleton className="h-9 w-36" rounded="rounded-full" />
        </div>
        <SkeletonList rows={2} />
      </SkeletonCard>

      <SkeletonCard>
        <Skeleton className="mb-2 h-5 w-56" />
        <Skeleton className="mb-4 h-3 w-72" />
        <Skeleton className="h-20 w-full" rounded="rounded-2xl" />
      </SkeletonCard>
    </div>
  );
}

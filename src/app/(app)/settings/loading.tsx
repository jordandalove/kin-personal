import { Skeleton, SkeletonCard } from "@/components/skeleton";

export default function SettingsLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-3 w-64" />
      </div>
      <SkeletonCard className="p-5">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10" rounded="rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-44" />
            <Skeleton className="h-2.5 w-64" />
          </div>
        </div>
      </SkeletonCard>
      <SkeletonCard>
        <div className="space-y-5">
          <Skeleton className="h-5 w-44" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Skeleton className="h-10 w-full" rounded="rounded-xl" />
            <Skeleton className="h-10 w-full" rounded="rounded-xl" />
          </div>
          <Skeleton className="h-10 w-full" rounded="rounded-xl" />
          <Skeleton className="h-20 w-full" rounded="rounded-2xl" />
          <Skeleton className="h-20 w-full" rounded="rounded-2xl" />
        </div>
      </SkeletonCard>
    </div>
  );
}

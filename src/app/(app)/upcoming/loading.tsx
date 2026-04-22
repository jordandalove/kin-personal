import {
  SkeletonHeader,
  SkeletonList,
  Skeleton,
} from "@/components/skeleton";

export default function UpcomingLoading() {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <SkeletonHeader />

      <div className="flex justify-end">
        <Skeleton className="h-9 w-32" rounded="rounded-full" />
      </div>

      <section>
        <Skeleton className="mb-4 h-5 w-40" />
        <SkeletonList rows={3} />
      </section>

      <section>
        <Skeleton className="mb-4 h-5 w-56" />
        <SkeletonList rows={3} />
      </section>
    </div>
  );
}

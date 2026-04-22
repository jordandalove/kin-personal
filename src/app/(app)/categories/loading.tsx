import { SkeletonHeader, SkeletonList, Skeleton } from "@/components/skeleton";

export default function CategoriesLoading() {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <SkeletonHeader />
      <section>
        <Skeleton className="mb-4 h-5 w-24" />
        <SkeletonList rows={6} />
      </section>
      <section>
        <Skeleton className="mb-4 h-5 w-20" />
        <SkeletonList rows={2} />
      </section>
    </div>
  );
}

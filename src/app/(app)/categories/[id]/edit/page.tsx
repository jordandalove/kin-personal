import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { updateCategoryAction } from "@/server/actions/categories";
import { CategoryForm } from "@/components/category-form";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { householdId } = await requireHousehold();

  const category = await prisma.category.findFirst({
    where: { id, householdId },
  });
  if (!category) notFound();

  const boundUpdate = updateCategoryAction.bind(null, id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight lg:text-4xl text-foreground">
            Edit category
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Update the name, icon, or color.
          </p>
        </div>
        <Link
          href="/categories"
          className="text-sm font-semibold text-foreground/60 hover:text-foreground"
        >
          ← Back
        </Link>
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <CategoryForm
          mode="edit"
          action={boundUpdate}
          submitLabel="Save changes"
          defaults={{
            name: category.name,
            icon: category.icon ?? "",
            color: category.color ?? "",
            isIncome: category.isIncome,
          }}
        />
      </section>
    </div>
  );
}

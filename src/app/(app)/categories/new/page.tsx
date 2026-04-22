import Link from "next/link";
import { redirect } from "next/navigation";
import { requireHousehold } from "@/lib/session";
import {
  createCategoryAction,
  type CategoryActionState,
} from "@/server/actions/categories";
import { CategoryForm } from "@/components/category-form";

export default async function NewCategoryPage() {
  await requireHousehold();

  async function createAndReturn(
    prev: CategoryActionState,
    formData: FormData
  ): Promise<CategoryActionState> {
    "use server";
    const result = await createCategoryAction(prev, formData);
    if (!result?.error) redirect("/categories");
    return result;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-foreground lg:text-4xl">
            New category
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Custom category with its own icon and color.
          </p>
        </div>
        <Link
          href="/categories"
          className="text-sm font-semibold text-foreground/60 transition hover:text-foreground"
        >
          ← Back
        </Link>
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <CategoryForm
          mode="create"
          action={createAndReturn}
          submitLabel="Add category"
        />
      </section>
    </div>
  );
}

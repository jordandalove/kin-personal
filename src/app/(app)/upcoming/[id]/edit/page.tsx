import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { updateScheduledAction } from "@/server/actions/scheduled";
import { TransactionForm } from "@/components/transaction-form";

export default async function EditScheduledPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { householdId } = await requireHousehold();

  const [scheduled, categories] = await Promise.all([
    prisma.scheduled.findFirst({ where: { id, householdId } }),
    prisma.category.findMany({
      where: { householdId },
      orderBy: [{ isIncome: "asc" }, { name: "asc" }],
    }),
  ]);

  if (!scheduled) notFound();

  const boundUpdate = updateScheduledAction.bind(null, id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight lg:text-4xl text-foreground">
            Edit scheduled
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Update the details and save.
          </p>
        </div>
        <Link
          href="/upcoming"
          className="text-sm font-semibold text-foreground/60 hover:text-foreground"
        >
          ← Back
        </Link>
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <TransactionForm
          mode="edit"
          categories={categories}
          action={boundUpdate}
          submitLabel="Save changes"
          defaults={{
            categoryId: scheduled.categoryId,
            amount: scheduled.amount.toString(),
            type: scheduled.type,
            date: scheduled.dueDate.toISOString().slice(0, 10),
            description: scheduled.description ?? "",
          }}
        />
      </section>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { updateTransactionAction } from "@/server/actions/transactions";
import { TransactionForm } from "@/components/transaction-form";
import { DeleteTransactionButton } from "@/components/delete-transaction-button";

export default async function EditTransactionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { householdId } = await requireHousehold();

  const [tx, categories] = await Promise.all([
    prisma.transaction.findFirst({
      where: { id, householdId },
    }),
    prisma.category.findMany({
      where: { householdId },
      orderBy: [{ isIncome: "asc" }, { name: "asc" }],
    }),
  ]);

  if (!tx) notFound();

  const boundUpdate = updateTransactionAction.bind(null, id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight lg:text-4xl text-foreground">
            Edit transaction
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Update the details and save.
          </p>
        </div>
        <Link
          href="/transactions"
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
            categoryId: tx.categoryId,
            amount: tx.amount.toString(),
            type: tx.type,
            date: tx.date.toISOString().slice(0, 10),
            description: tx.description ?? "",
          }}
        />
      </section>

      <section className="flex justify-end">
        <DeleteTransactionButton id={id} />
      </section>
    </div>
  );
}

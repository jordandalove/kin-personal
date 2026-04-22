import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import {
  createTransactionAction,
  type TxActionState,
} from "@/server/actions/transactions";
import { TransactionForm } from "@/components/transaction-form";

export default async function NewTransactionPage() {
  const { householdId } = await requireHousehold();
  const categories = await prisma.category.findMany({
    where: { householdId },
    orderBy: [{ isIncome: "asc" }, { name: "asc" }],
  });

  async function createAndReturn(
    prev: TxActionState,
    formData: FormData
  ): Promise<TxActionState> {
    "use server";
    const result = await createTransactionAction(prev, formData);
    if (!result?.error) redirect("/transactions");
    return result;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-foreground lg:text-4xl">
            New transaction
          </h1>
          <p className="mt-1 text-sm text-foreground/60">
            Add an expense or income.
          </p>
        </div>
        <Link
          href="/transactions"
          className="text-sm font-semibold text-foreground/60 transition hover:text-foreground"
        >
          ← Back
        </Link>
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <TransactionForm
          mode="create"
          categories={categories}
          action={createAndReturn}
          submitLabel="Add transaction"
        />
      </section>
    </div>
  );
}

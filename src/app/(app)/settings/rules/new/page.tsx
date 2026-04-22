import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { createRuleAction } from "@/server/actions/rules";
import { RuleForm } from "@/components/rule-form";

export default async function NewRulePage() {
  const { householdId } = await requireHousehold();
  const categories = await prisma.category.findMany({
    where: { householdId },
    orderBy: [{ isIncome: "asc" }, { name: "asc" }],
    select: { id: true, name: true, isIncome: true },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-center justify-between gap-3">
        <Link
          href="/settings/rules"
          aria-label="Back to rules"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground/70 transition-all hover:bg-hover/60 hover:text-foreground active:scale-90"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-display flex-1 text-center text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
          New rule
        </h1>
        <div className="w-10" />
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <RuleForm
          mode="create"
          action={createRuleAction}
          categories={categories}
          submitLabel="Create rule"
        />
      </section>
    </div>
  );
}

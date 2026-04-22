import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireHousehold } from "@/lib/session";
import { updateRuleAction } from "@/server/actions/rules";
import { RuleForm } from "@/components/rule-form";

export default async function EditRulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { householdId } = await requireHousehold();

  const [rule, categories] = await Promise.all([
    prisma.transactionRule.findFirst({ where: { id, householdId } }),
    prisma.category.findMany({
      where: { householdId },
      orderBy: [{ isIncome: "asc" }, { name: "asc" }],
      select: { id: true, name: true, isIncome: true },
    }),
  ]);

  if (!rule) notFound();

  const boundUpdate = updateRuleAction.bind(null, id);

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
          Edit rule
        </h1>
        <div className="w-10" />
      </header>

      <section className="rounded-3xl border border-foreground/10 bg-surface/80 p-6 backdrop-blur">
        <RuleForm
          mode="edit"
          action={boundUpdate}
          categories={categories}
          submitLabel="Save changes"
          defaults={{
            name: rule.name,
            matchDescription: rule.matchDescription,
            matchMinAmount:
              rule.matchMinAmount !== null
                ? Number(rule.matchMinAmount.toString())
                : null,
            matchMaxAmount:
              rule.matchMaxAmount !== null
                ? Number(rule.matchMaxAmount.toString())
                : null,
            matchType: rule.matchType,
            setCategoryId: rule.setCategoryId,
            setDescription: rule.setDescription,
            enabled: rule.enabled,
          }}
        />
      </section>
    </div>
  );
}

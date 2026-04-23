"use client";

import { useActionState, useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import {
  updateSettingsAction,
  analyzeSettingsAction,
  type SettingsActionState,
} from "@/server/actions/user-settings";
import { WEEKDAY_LABELS, CYCLE_LABELS } from "@/lib/user-settings";
import type { UserSettings } from "@/lib/user-settings";
import { TIMEZONE_OPTIONS } from "@/lib/timezone";

type Analysis = Awaited<ReturnType<typeof analyzeSettingsAction>>;

const selectCls =
  "w-full appearance-none rounded-xl border border-foreground/15 bg-input/50 px-3 py-2 pr-9 text-sm outline-none transition focus:border-terracotta focus:bg-surface focus:ring-2 focus:ring-terracotta/20 bg-chevron bg-no-repeat bg-[length:1rem_1rem] bg-[right_0.625rem_center]";

const inputCls =
  "w-full rounded-xl border border-foreground/15 bg-input/50 px-3 py-2 text-sm outline-none transition focus:border-terracotta focus:bg-surface focus:ring-2 focus:ring-terracotta/20";

export function SettingsForm({ initial }: { initial: UserSettings }) {
  const [state, formAction, pending] = useActionState<
    SettingsActionState,
    FormData
  >(updateSettingsAction, undefined);

  const [weekStartDay, setWeekStartDay] = useState(initial.weekStartDay);
  const [cycleKind, setCycleKind] = useState(initial.cycleKind);
  const [anchor, setAnchor] = useState(
    initial.cycleAnchorDate
      ? initial.cycleAnchorDate.toISOString().slice(0, 10)
      : ""
  );

  const [otpEnabled, setOtpEnabled] = useState(initial.otpEnabled);
  const [savingsTarget, setSavingsTarget] = useState(
    initial.monthlySavingsTarget !== null
      ? String(initial.monthlySavingsTarget)
      : ""
  );
  const [timezone, setTimezone] = useState(initial.timezone);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [analyzing, startAnalyze] = useTransition();

  const runAnalyze = () => {
    startAnalyze(async () => {
      const result = await analyzeSettingsAction();
      setAnalysis(result);
      if (result.detected) {
        setWeekStartDay(result.suggestedWeekStartDay);
        setCycleKind(result.cycleKind);
        if (result.suggestedAnchorDate) {
          setAnchor(result.suggestedAnchorDate.toISOString().slice(0, 10));
        }
      }
    });
  };

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-foreground">
            Cycle & week-start
          </h3>
          <button
            type="button"
            onClick={runAnalyze}
            disabled={analyzing}
            className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15 bg-surface px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-hover/60 disabled:opacity-50"
          >
            <Sparkles size={12} aria-hidden />
            {analyzing ? "Analyzing…" : "Auto-detect from history"}
          </button>
        </div>
        {analysis && (
          <div
            className={`mb-3 rounded-xl border px-3 py-2 text-xs ${
              analysis.detected
                ? "border-sage/30 bg-sage/10 text-foreground/80"
                : "border-foreground/15 bg-input/30 text-foreground/60"
            }`}
          >
            {analysis.note}
            {analysis.detected && (
              <>
                {" "}
                We suggested <strong>{CYCLE_LABELS[analysis.cycleKind]}</strong>{" "}
                and a week that starts on{" "}
                <strong>{WEEKDAY_LABELS[analysis.suggestedWeekStartDay]}</strong>.
              </>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-foreground/50">
            Pay cycle
          </span>
          <select
            name="cycleKind"
            value={cycleKind}
            onChange={(e) =>
              setCycleKind(e.target.value as UserSettings["cycleKind"])
            }
            className={selectCls}
          >
            {(Object.keys(CYCLE_LABELS) as UserSettings["cycleKind"][]).map(
              (k) => (
                <option key={k} value={k}>
                  {CYCLE_LABELS[k]}
                </option>
              )
            )}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-foreground/50">
            Budget week starts on
          </span>
          <select
            name="weekStartDay"
            value={weekStartDay}
            onChange={(e) => setWeekStartDay(Number(e.target.value))}
            className={selectCls}
          >
            {WEEKDAY_LABELS.map((label, i) => (
              <option key={label} value={i}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="block md:col-span-2">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-foreground/50">
            Cycle anchor date
            <span className="ml-1 font-normal normal-case text-foreground/40">
              — the most recent payday (optional, used for biweekly &
              semimonthly cycles)
            </span>
          </span>
          <input
            type="date"
            name="cycleAnchorDate"
            value={anchor}
            onChange={(e) => setAnchor(e.target.value)}
            className={inputCls}
          />
        </label>

        <label className="block md:col-span-2">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-foreground/50">
            Timezone
            <span className="ml-1 font-normal normal-case text-foreground/40">
              — used to send your weekly recap at the right local time
            </span>
          </span>
          <select
            name="timezone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className={selectCls}
          >
            {TIMEZONE_OPTIONS.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="border-t border-foreground/10 pt-5">
        <h3 className="font-display mb-2 text-lg font-semibold text-foreground">
          Savings goal
        </h3>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-foreground/50">
            Monthly savings target
            <span className="ml-1 font-normal normal-case text-foreground/40">
              — how much you aim to save each month (optional)
            </span>
          </span>
          <div className="relative max-w-xs">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-foreground/50">
              $
            </span>
            <input
              type="number"
              name="monthlySavingsTarget"
              step="1"
              min="0"
              inputMode="decimal"
              placeholder="e.g. 1000"
              value={savingsTarget}
              onChange={(e) => setSavingsTarget(e.target.value)}
              className={`${inputCls} pl-6`}
            />
          </div>
        </label>
      </div>

      <div className="border-t border-foreground/10 pt-5">
        <h3 className="font-display mb-2 text-lg font-semibold text-foreground">
          Security
        </h3>
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-foreground/10 bg-input/30 p-4">
          <input
            type="checkbox"
            name="otpEnabled"
            checked={otpEnabled}
            onChange={(e) => setOtpEnabled(e.target.checked)}
            className="mt-1 h-4 w-4 accent-terracotta"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Email verification code on sign-in (2FA)
            </p>
            <p className="mt-0.5 text-xs text-foreground/60">
              After your password, you&rsquo;ll enter a 6-digit code emailed to{" "}
              <span className="font-semibold">{initial ? "you" : ""}</span>.
              Adds a second layer of protection if your password leaks.
            </p>
          </div>
        </label>
      </div>

      {state?.error && (
        <p className="text-sm text-terracotta">{state.error}</p>
      )}
      {state?.ok && (
        <p className="text-sm text-moss">Saved.</p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-terracotta px-5 py-2 text-sm font-semibold text-cream transition-all hover:bg-terracotta/90 active:scale-[0.98] disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}

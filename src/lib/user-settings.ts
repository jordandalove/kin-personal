import { prisma } from "@/lib/prisma";

export type HouseholdSettings = {
  weekStartDay: number;
  cycleKind: "WEEKLY" | "BIWEEKLY" | "SEMIMONTHLY" | "MONTHLY";
  cycleAnchorDate: Date | null;
  monthlySavingsTarget: number | null;
  timezone: string;
};

const DEFAULT_SETTINGS: HouseholdSettings = {
  weekStartDay: 1,
  cycleKind: "MONTHLY",
  cycleAnchorDate: null,
  monthlySavingsTarget: null,
  timezone: "America/Los_Angeles",
};

export async function getHouseholdSettings(
  householdId: string
): Promise<HouseholdSettings> {
  const h = await prisma.household.findUnique({
    where: { id: householdId },
    select: {
      weekStartDay: true,
      cycleKind: true,
      cycleAnchorDate: true,
      monthlySavingsTarget: true,
      timezone: true,
    },
  });
  if (!h) return DEFAULT_SETTINGS;
  return {
    weekStartDay: h.weekStartDay,
    cycleKind: h.cycleKind,
    cycleAnchorDate: h.cycleAnchorDate,
    monthlySavingsTarget:
      h.monthlySavingsTarget !== null
        ? Number(h.monthlySavingsTarget.toString())
        : null,
    timezone: h.timezone,
  };
}

export const WEEKDAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const CYCLE_LABELS: Record<HouseholdSettings["cycleKind"], string> = {
  WEEKLY: "Weekly",
  BIWEEKLY: "Biweekly (every 2 weeks)",
  SEMIMONTHLY: "Semimonthly (twice a month)",
  MONTHLY: "Monthly",
};

// Shape passed to the settings form — merges household + per-user (otp) fields.
export type UserSettings = HouseholdSettings & { otpEnabled: boolean };

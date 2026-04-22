import { prisma } from "@/lib/prisma";

export type UserSettings = {
  weekStartDay: number;
  cycleKind: "WEEKLY" | "BIWEEKLY" | "SEMIMONTHLY" | "MONTHLY";
  cycleAnchorDate: Date | null;
  otpEnabled: boolean;
  monthlySavingsTarget: number | null;
};

const DEFAULT_SETTINGS: UserSettings = {
  weekStartDay: 1,
  cycleKind: "MONTHLY",
  cycleAnchorDate: null,
  otpEnabled: false,
  monthlySavingsTarget: null,
};

export async function getUserSettings(userId: string): Promise<UserSettings> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      weekStartDay: true,
      cycleKind: true,
      cycleAnchorDate: true,
      otpEnabled: true,
      monthlySavingsTarget: true,
    },
  });
  if (!user) return DEFAULT_SETTINGS;
  return {
    weekStartDay: user.weekStartDay,
    cycleKind: user.cycleKind,
    cycleAnchorDate: user.cycleAnchorDate,
    otpEnabled: user.otpEnabled,
    monthlySavingsTarget:
      user.monthlySavingsTarget !== null
        ? Number(user.monthlySavingsTarget.toString())
        : null,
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

export const CYCLE_LABELS: Record<UserSettings["cycleKind"], string> = {
  WEEKLY: "Weekly",
  BIWEEKLY: "Biweekly (every 2 weeks)",
  SEMIMONTHLY: "Semimonthly (twice a month)",
  MONTHLY: "Monthly",
};

/**
 * Tiny timezone helpers built on Intl — no external dep. Used by the
 * weekly-summary cron to figure out "is it 8am in this household's
 * local time" without dragging in date-fns-tz.
 */

/**
 * Return the local hour (0-23) at the given Date in the given IANA tz.
 * Falls back to the Date's UTC hour if the tz string is invalid.
 */
export function localHourIn(date: Date, timezone: string): number {
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: timezone,
    });
    const parts = fmt.formatToParts(date);
    const hourPart = parts.find((p) => p.type === "hour");
    if (!hourPart) return date.getUTCHours();
    // Intl returns "24" for midnight in some locales — normalize to 0.
    const h = Number(hourPart.value);
    return h === 24 ? 0 : h;
  } catch {
    return date.getUTCHours();
  }
}

/**
 * Day-of-week (0=Sun..6=Sat) at the given Date in the given IANA tz.
 */
export function localDayOfWeekIn(date: Date, timezone: string): number {
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      timeZone: timezone,
    });
    const wd = fmt.format(date);
    const map: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    return map[wd] ?? date.getUTCDay();
  } catch {
    return date.getUTCDay();
  }
}

/** Curated list of common timezones for the Settings dropdown. */
export const TIMEZONE_OPTIONS: { value: string; label: string }[] = [
  { value: "America/Los_Angeles", label: "Pacific (Los Angeles)" },
  { value: "America/Denver", label: "Mountain (Denver)" },
  { value: "America/Phoenix", label: "Arizona (no DST)" },
  { value: "America/Chicago", label: "Central (Chicago)" },
  { value: "America/New_York", label: "Eastern (New York)" },
  { value: "America/Anchorage", label: "Alaska (Anchorage)" },
  { value: "Pacific/Honolulu", label: "Hawaii (Honolulu)" },
  { value: "America/Toronto", label: "Eastern Canada (Toronto)" },
  { value: "Europe/London", label: "UK (London)" },
  { value: "Europe/Paris", label: "Central Europe (Paris)" },
  { value: "Australia/Sydney", label: "Australia (Sydney)" },
  { value: "UTC", label: "UTC" },
];

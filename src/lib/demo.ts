export const DEMO_EMAIL_SUFFIX = "@kin.local";

export function isDemoEmail(email: string | null | undefined): boolean {
  return !!email && email.endsWith(DEMO_EMAIL_SUFFIX);
}

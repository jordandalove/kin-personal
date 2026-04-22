import { cookies } from "next/headers";

export type Theme = "light" | "dark";

const COOKIE_NAME = "kin-theme";

export async function getTheme(): Promise<Theme> {
  const store = await cookies();
  const value = store.get(COOKIE_NAME)?.value;
  return value === "dark" ? "dark" : "light";
}

export { COOKIE_NAME as THEME_COOKIE };

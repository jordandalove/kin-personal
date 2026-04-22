import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

/** Publicly accessible regardless of auth state. */
const ALWAYS_PUBLIC = ["/privacy", "/terms", "/invite"];
/** Public, but logged-in users get bounced to the app. */
const AUTH_PUBLIC = ["/login", "/register"];

export const proxy = auth((req) => {
  const { pathname } = req.nextUrl;
  const isAlwaysPublic = ALWAYS_PUBLIC.some((p) => pathname.startsWith(p));
  if (isAlwaysPublic) return NextResponse.next();

  const isAuthPublic = AUTH_PUBLIC.some((p) => pathname.startsWith(p));
  const isLoggedIn = !!req.auth;

  if (!isLoggedIn && !isAuthPublic) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  if (isLoggedIn && isAuthPublic) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};

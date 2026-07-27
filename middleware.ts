import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

// Uses the Edge-safe config only (no Credentials provider) - see auth.config.ts.
const { auth } = NextAuth(authConfig);

// Task 3.6: single enforcement point for "unauthenticated users are rejected" -
// covers every app page and API route (transform, parse, review, export) in one
// place instead of a per-route check. /api/auth/* and /login stay open so sign-in
// itself is reachable.
export default auth((request) => {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/auth") || pathname === "/login") {
    return NextResponse.next();
  }

  if (!request.auth) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.nextUrl);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

import { NextResponse } from "next/server";

// Temporary visual-demo mode: pages are public; server-side APIs keep their auth checks.
export function middleware(request) {
  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:jpg|jpeg|png|svg)$).*)",
  ],
};

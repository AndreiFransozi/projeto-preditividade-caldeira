import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

export async function middleware(request) {
  let response = NextResponse.next({ request });
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  const supabase = createServerClient(url, key, {
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
        Object.entries(headers ?? {}).forEach(([name, value]) => {
          response.headers.set(name, value);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;
  const isPublic =
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/esqueci-senha" ||
    pathname.startsWith("/esqueci-senha/") ||
    pathname === "/redefinir-senha" ||
    pathname.startsWith("/redefinir-senha/") ||
    pathname === "/auth/login" ||
    pathname === "/auth/signup" ||
    pathname === "/auth/logout" ||
    pathname === "/auth/password-reset" ||
    pathname === "/auth/password-update" ||
    pathname === "/auth/confirm" ||
    pathname === "/auth/callback" ||
    pathname.startsWith("/auth/callback/") ||
    pathname === "/api/caldeiras";

  function preserveAuthResponse(target) {
    response.cookies.getAll().forEach((cookie) => {
      target.cookies.set(cookie);
    });
    ["Cache-Control", "Expires", "Pragma"].forEach((name) => {
      const value = response.headers.get(name);
      if (value) target.headers.set(name, value);
    });
    return target;
  }

  if (!user && !isPublic) {
    return preserveAuthResponse(
      NextResponse.redirect(new URL("/login", request.url))
    );
  }

  if (user && (pathname === "/login" || pathname.startsWith("/login/"))) {
    return preserveAuthResponse(
      NextResponse.redirect(new URL("/dashboard", request.url))
    );
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:jpg|jpeg|png|svg)$).*)",
  ],
};

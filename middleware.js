import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

const publicPages = new Set([
  "/login",
  "/cadastro",
  "/esqueci-senha",
  "/redefinir-senha",
]);

function redirect(request, pathname, cookiesToSet = []) {
  const destination = request.nextUrl.clone();
  destination.pathname = pathname;
  destination.search = "";
  const response = NextResponse.redirect(destination);
  cookiesToSet.forEach(({ name, value, options }) =>
    response.cookies.set(name, value, options)
  );
  return response;
}

export async function middleware(request) {
  const pathname = request.nextUrl.pathname;
  if (pathname.startsWith("/api/") || pathname.startsWith("/auth/")) {
    return NextResponse.next();
  }

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return publicPages.has(pathname)
      ? NextResponse.next()
      : redirect(request, "/login");
  }

  let response = NextResponse.next({ request });
  let refreshedCookies = [];
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        refreshedCookies = cookiesToSet;
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user && pathname.startsWith("/admin")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (!["ceo", "dev"].includes(profile?.role)) {
      return redirect(request, "/minhas-caldeiras", refreshedCookies);
    }
  }

  if (user && (pathname === "/" || pathname === "/login" || pathname === "/cadastro")) {
    return redirect(request, "/caracterizacao-equipamento", refreshedCookies);
  }

  if (!user && !publicPages.has(pathname)) {
    const destination = request.nextUrl.clone();
    destination.pathname = "/login";
    destination.searchParams.set(
      "next",
      `${request.nextUrl.pathname}${request.nextUrl.search}`
    );
    const redirectResponse = NextResponse.redirect(destination);
    refreshedCookies.forEach(({ name, value, options }) =>
      redirectResponse.cookies.set(name, value, options)
    );
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:jpg|jpeg|png|svg)$).*)",
  ],
};

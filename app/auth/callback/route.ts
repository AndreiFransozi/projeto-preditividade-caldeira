import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  PASSWORD_RECOVERY_COOKIE,
  PASSWORD_RECOVERY_COOKIE_OPTIONS,
} from "@/lib/auth/password-recovery";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const response = NextResponse.redirect(
        new URL("/caracterizacao-equipamento", origin)
      );
      response.headers.set("Cache-Control", "no-store");
      response.cookies.set(PASSWORD_RECOVERY_COOKIE, "", {
        ...PASSWORD_RECOVERY_COOKIE_OPTIONS,
        maxAge: 0,
      });
      return response;
    }
  }

  const response = NextResponse.redirect(
    new URL("/login?error=auth_callback", origin)
  );
  response.headers.set("Cache-Control", "no-store");
  return response;
}

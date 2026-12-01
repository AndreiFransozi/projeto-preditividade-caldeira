import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  PASSWORD_RECOVERY_COOKIE,
  PASSWORD_RECOVERY_COOKIE_OPTIONS,
} from "@/lib/auth/password-recovery";

export async function POST() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });

  if (error) {
    const response = NextResponse.json(
      { error: "Não foi possível encerrar a sessão. Tente novamente." },
      { status: 500 }
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  const response = NextResponse.json({ success: true });
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(PASSWORD_RECOVERY_COOKIE, "", {
    ...PASSWORD_RECOVERY_COOKIE_OPTIONS,
    maxAge: 0,
  });
  return response;
}

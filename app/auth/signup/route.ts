import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { passwordResetSchema } from "@/lib/password-reset-schema";
import {
  PASSWORD_RECOVERY_COOKIE,
  PASSWORD_RECOVERY_COOKIE_OPTIONS,
} from "@/lib/auth/password-recovery";

function jsonResponse(body: object, status = 200) {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse(
      { error: "Não foi possível concluir o cadastro." },
      400
    );
  }

  if (!payload || typeof payload !== "object") {
    return jsonResponse(
      { error: "Não foi possível concluir o cadastro." },
      400
    );
  }

  const { email, password, fullName, companyName } = payload as {
    email?: unknown;
    password?: unknown;
    fullName?: unknown;
    companyName?: unknown;
  };
  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (vercelHost ? `https://${vercelHost}` : undefined);
  const passwordValidation = passwordResetSchema.safeParse({
    password,
    confirmPassword: password,
  });

  if (
    typeof email !== "string" ||
    !z.string().trim().email().safeParse(email).success ||
    !passwordValidation.success
  ) {
    return jsonResponse(
      { error: "Não foi possível concluir o cadastro." },
      400
    );
  }

  if (!siteUrl) {
    console.error("Sign-up is unavailable: NEXT_PUBLIC_SITE_URL is missing.");
    return jsonResponse(
      { error: "Cadastro temporariamente indisponível. Tente novamente mais tarde." },
      500
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password: passwordValidation.data.password,
    options: {
      emailRedirectTo: `${siteUrl.replace(/\/$/, "")}/auth/callback`,
      data: {
        full_name: typeof fullName === "string" ? fullName.trim() : "",
        company_name:
          typeof companyName === "string" ? companyName.trim() : "",
      },
    },
  });

  if (error) {
    console.error("Supabase sign-up failed.", {
      code: error.code,
      status: error.status,
      message: error.message,
    });
    return jsonResponse(
      { error: "Não foi possível concluir o cadastro." },
      typeof error.status === "number" &&
        error.status >= 400 &&
        error.status < 600
        ? error.status
        : 500
    );
  }

  const response = jsonResponse({
    confirmationRequired: !data.session,
  });
  response.cookies.set(PASSWORD_RECOVERY_COOKIE, "", {
    ...PASSWORD_RECOVERY_COOKIE_OPTIONS,
    maxAge: 0,
  });
  return response;
}

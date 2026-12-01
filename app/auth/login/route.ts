import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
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
  let credentials: unknown;
  try {
    credentials = await request.json();
  } catch {
    return jsonResponse({ error: "Informe usuário e senha." }, 400);
  }

  if (!credentials || typeof credentials !== "object") {
    return jsonResponse({ error: "Informe usuário e senha." }, 400);
  }

  const { identifier, password } = credentials as {
    identifier?: unknown;
    password?: unknown;
  };
  if (
    typeof identifier !== "string" ||
    !identifier.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return jsonResponse({ error: "Informe usuário e senha." }, 400);
  }

  const normalizedIdentifier = identifier.trim();
  let email = normalizedIdentifier;

  if (!normalizedIdentifier.includes("@")) {
    const configuredUsername = process.env.DEV_LOGIN_USERNAME?.trim();
    const configuredEmail = process.env.DEV_LOGIN_EMAIL?.trim();
    if (
      !configuredUsername ||
      !configuredEmail ||
      normalizedIdentifier.toLowerCase() !== configuredUsername.toLowerCase()
    ) {
      return jsonResponse({ error: "Usuário ou senha inválidos." }, 401);
    }
    email = configuredEmail;
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return jsonResponse({ error: "Usuário ou senha inválidos." }, 401);
  }

  const response = jsonResponse({ success: true });
  response.cookies.set(PASSWORD_RECOVERY_COOKIE, "", {
    ...PASSWORD_RECOVERY_COOKIE_OPTIONS,
    maxAge: 0,
  });
  return response;
}

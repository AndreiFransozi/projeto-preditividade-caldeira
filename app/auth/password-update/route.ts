import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { passwordResetSchema } from "@/lib/password-reset-schema";
import {
  isValidRecoveryProof,
  PASSWORD_RECOVERY_COOKIE,
  PASSWORD_RECOVERY_COOKIE_OPTIONS,
} from "@/lib/auth/password-recovery";

function clearRecoveryCookie(response: NextResponse) {
  response.cookies.set(PASSWORD_RECOVERY_COOKIE, "", {
    ...PASSWORD_RECOVERY_COOKIE_OPTIONS,
    maxAge: 0,
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}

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
    return jsonResponse({ error: "Dados de senha inválidos." }, 400);
  }

  const validation = passwordResetSchema.safeParse(payload);
  if (!validation.success) {
    return jsonResponse(
      { error: validation.error.issues[0]?.message ?? "Senha inválida." },
      400
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (
    userError ||
    !user ||
    !isValidRecoveryProof(
      request.cookies.get(PASSWORD_RECOVERY_COOKIE)?.value,
      user.id
    )
  ) {
    return clearRecoveryCookie(
      jsonResponse({ error: "O link de recuperação é inválido ou expirou." }, 401)
    );
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: validation.data.password,
  });

  if (updateError) {
    return jsonResponse(
      { error: "Não foi possível atualizar a senha. Solicite um novo link." },
      400
    );
  }

  const { error: otherSessionsError } = await supabase.auth.signOut({
    scope: "others",
  });
  const { error: currentSessionError } = await supabase.auth.signOut({
    scope: "local",
  });

  const response =
    otherSessionsError || currentSessionError
      ? jsonResponse(
          {
            error:
              "A senha foi alterada, mas não foi possível encerrar todas as sessões. Entre novamente e revise as sessões ativas.",
          },
          503
        )
      : jsonResponse({ success: true });

  return clearRecoveryCookie(response);
}

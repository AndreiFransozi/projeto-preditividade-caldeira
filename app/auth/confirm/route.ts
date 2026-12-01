import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createRecoveryProof,
  isRecoverySecretConfigured,
  PASSWORD_RECOVERY_COOKIE,
  PASSWORD_RECOVERY_COOKIE_OPTIONS,
} from "@/lib/auth/password-recovery";

const invalidLinkPath = "/esqueci-senha?erro=link_invalido";
const defaultNextPath = "/redefinir-senha";

function isSafeInternalPath(path: string) {
  if (
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("\\") ||
    /^https?:/i.test(path)
  ) {
    return false;
  }

  try {
    const decodedPath = decodeURIComponent(path);
    if (
      decodedPath.startsWith("//") ||
      decodedPath.includes("\\") ||
      /^https?:/i.test(decodedPath)
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

function redirectToInvalidLink(request: NextRequest) {
  const response = NextResponse.redirect(
    new URL(invalidLinkPath, request.url)
  );
  response.cookies.set(PASSWORD_RECOVERY_COOKIE, "", {
    ...PASSWORD_RECOVERY_COOKIE_OPTIONS,
    maxAge: 0,
  });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const requestedNext = searchParams.get("next") ?? defaultNextPath;

  if (
    !tokenHash ||
    type !== "recovery" ||
    !isSafeInternalPath(requestedNext)
  ) {
    return redirectToInvalidLink(request);
  }

  if (!isRecoverySecretConfigured()) {
    console.error("Password recovery is not configured correctly.");
    return redirectToInvalidLink(request);
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({
      type: "recovery",
      token_hash: tokenHash,
    });

    if (error || !data.user || !data.session) {
      return redirectToInvalidLink(request);
    }

    const recoveryProof = createRecoveryProof(data.user.id);
    const destination = new URL(requestedNext, request.url);
    if (destination.origin !== new URL(request.url).origin) {
      return redirectToInvalidLink(request);
    }

    const response = NextResponse.redirect(destination);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.cookies.set(PASSWORD_RECOVERY_COOKIE, recoveryProof, {
      ...PASSWORD_RECOVERY_COOKIE_OPTIONS,
      maxAge: 10 * 60,
    });
    return response;
  } catch {
    console.error("Password recovery confirmation failed.");
    return redirectToInvalidLink(request);
  }
}

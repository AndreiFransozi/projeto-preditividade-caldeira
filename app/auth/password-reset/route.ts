import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isRecoverySecretConfigured } from "@/lib/auth/password-recovery";
import { getSiteUrl } from "@/lib/auth/site-url";

function genericResponse() {
  const response = NextResponse.json({ accepted: true }, { status: 200 });
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function POST(request: NextRequest) {
  try {
    const payload: unknown = await request.json();
    if (!payload || typeof payload !== "object") {
      return genericResponse();
    }

    const { email, turnstileToken } = payload as {
      email?: unknown;
      turnstileToken?: unknown;
    };

    if (typeof email !== "string" || !email.trim()) {
      return genericResponse();
    }

    const siteUrl = getSiteUrl();
    if (!siteUrl) {
      console.error(
        "Password reset failed: no site URL is configured or available from Vercel."
      );
      return genericResponse();
    }
    if (!isRecoverySecretConfigured()) {
      console.error("Password reset failed: recovery secret is missing.");
      return genericResponse();
    }

    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
    const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (Boolean(turnstileSecret) !== Boolean(turnstileSiteKey)) {
      return genericResponse();
    }

    if (turnstileSecret) {
      if (typeof turnstileToken !== "string" || !turnstileToken) {
        return genericResponse();
      }

      const verification = new URLSearchParams({
        secret: turnstileSecret,
        response: turnstileToken,
      });
      const captchaResponse = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: verification,
          cache: "no-store",
        }
      );
      const captchaResult: { success?: boolean; hostname?: string } =
        await captchaResponse.json();
      if (
        !captchaResponse.ok ||
        !captchaResult.success ||
        captchaResult.hostname !== new URL(siteUrl).hostname
      ) {
        return genericResponse();
      }
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${siteUrl.replace(/\/$/, "")}/auth/confirm?next=/redefinir-senha`,
    });

    if (error) {
      console.error("Password reset email request failed.");
    }
  } catch {
    console.error("Password reset request could not be completed.");
  }

  return genericResponse();
}

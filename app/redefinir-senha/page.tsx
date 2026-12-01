import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ResetPasswordForm from "./ResetPasswordForm";
import { createClient } from "@/lib/supabase/server";
import {
  isValidRecoveryProof,
  PASSWORD_RECOVERY_COOKIE,
} from "@/lib/auth/password-recovery";

export const dynamic = "force-dynamic";

export default async function RedefinirSenhaPage() {
  const cookieStore = await cookies();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (
    error ||
    !user ||
    !isValidRecoveryProof(
      cookieStore.get(PASSWORD_RECOVERY_COOKIE)?.value,
      user.id
    )
  ) {
    redirect("/esqueci-senha?erro=link_invalido");
  }

  return <ResetPasswordForm />;
}

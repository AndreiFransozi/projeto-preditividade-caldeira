import { createClient } from "@/lib/supabase/server";

export type UserRole = "ceo" | "dev" | "profissional";

export function isElevatedRole(role: UserRole | null) {
  return role === "ceo" || role === "dev";
}

export async function getCurrentUserWithRole() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { supabase, user: null, role: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, company_name")
    .eq("id", user.id)
    .maybeSingle();

  return {
    supabase,
    user,
    role: (profile?.role as UserRole | undefined) ?? "profissional",
  };
}

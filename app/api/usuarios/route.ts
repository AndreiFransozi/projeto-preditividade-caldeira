import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole, isElevatedRole } from "@/lib/auth/roles";

function jsonResponse(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  const { supabase, user, role } = await getCurrentUserWithRole();
  if (!user) {
    return jsonResponse({ error: "Você precisa entrar no sistema." }, 401);
  }
  if (!isElevatedRole(role)) {
    return jsonResponse({ error: "Acesso administrativo negado." }, 403);
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, company_name, role, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return jsonResponse({ error: "Não foi possível listar os usuários." }, 500);
  }

  return jsonResponse({ users: data ?? [] });
}

export async function PATCH(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Dados inválidos." }, 400);
  }

  const schema = z.object({
    userId: z.string().uuid(),
    role: z.enum(["ceo", "dev", "profissional"]),
  });
  const validation = schema.safeParse(payload);
  if (!validation.success) {
    return jsonResponse({ error: "Dados inválidos." }, 400);
  }

  const { supabase, user, role } = await getCurrentUserWithRole();
  if (!user) {
    return jsonResponse({ error: "Você precisa entrar no sistema." }, 401);
  }
  if (!isElevatedRole(role)) {
    return jsonResponse({ error: "Apenas CEO ou desenvolvedor pode alterar níveis de acesso." }, 403);
  }

  const { error } = await supabase.rpc("set_user_role", {
    target_user_id: validation.data.userId,
    target_role: validation.data.role,
  });
  if (error) {
    return jsonResponse({ error: error.message }, 403);
  }

  return jsonResponse({ success: true });
}

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import type { UserTablePreferenceDocument } from "@/lib/mongodb-types";
import { createClient } from "@/lib/supabase/server";

const configuracaoSchema = z.object({
  viewKey: z.string().trim().min(1).max(100),
  config: z.record(z.string(), z.unknown()),
});

export async function GET(request: NextRequest) {
  const viewKey = request.nextUrl.searchParams.get("viewKey");
  if (!viewKey) {
    return NextResponse.json({ error: "viewKey obrigatório." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const database = await connectDB();
    const data = await database
      .collection<UserTablePreferenceDocument>("user_table_preferences")
      .findOne({ user_id: user.id, view_key: viewKey });

    return NextResponse.json(
      { config: data?.config ?? null },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("MongoDB table preference query failed.", error);
    return NextResponse.json(
      { error: "Não foi possível consultar as preferências." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const validation = configuracaoSchema.safeParse(payload);
  if (!validation.success) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const database = await connectDB();
    await database
      .collection<UserTablePreferenceDocument>("user_table_preferences")
      .updateOne(
        { user_id: user.id, view_key: validation.data.viewKey },
        {
          $set: {
            config: validation.data.config,
            updated_at: new Date().toISOString(),
          },
          $setOnInsert: {
            user_id: user.id,
            view_key: validation.data.viewKey,
          },
        },
        { upsert: true }
      );
  } catch (error) {
    console.error("MongoDB table preference update failed.", error);
    return NextResponse.json(
      { error: "Não foi possível salvar as preferências." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}

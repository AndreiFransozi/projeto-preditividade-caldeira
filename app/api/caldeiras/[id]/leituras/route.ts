import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { mapLeitura, type LeituraRow } from "@/lib/supabase-mappers";

const leituraSchema = z.object({
  temperatura: z.number().finite(),
  pressao: z.number().finite().min(0),
  nivelAgua: z.number().finite().min(0).max(100).optional(),
  statusOperacional: z
    .enum(["normal", "atencao", "alarme", "desligada"])
    .optional(),
  riscoFalha: z.number().finite().optional(),
});

async function buscarCaldeira(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, caldeira: null };

  // O RLS garante que só aparece caldeira que o usuário pode ver.
  const { data: caldeira } = await supabase
    .from("caldeiras")
    .select("id, owner_id")
    .eq("id", id)
    .maybeSingle();

  return { supabase, user, caldeira };
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { supabase, user, caldeira } = await buscarCaldeira(id);

  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!caldeira) {
    return NextResponse.json(
      { error: "Caldeira não encontrada." },
      { status: 404 }
    );
  }

  const { data, error } = await supabase
    .from("leituras")
    .select("*")
    .eq("caldeira_id", id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    console.error("Supabase boiler readings query failed.", error);
    return NextResponse.json(
      { error: "Não foi possível consultar as leituras." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { leituras: ((data ?? []) as LeituraRow[]).map(mapLeitura) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Dados de leitura inválidos." }, { status: 400 });
  }

  const validation = leituraSchema.safeParse(payload);
  if (!validation.success) {
    return NextResponse.json({ error: "Dados de leitura inválidos." }, { status: 400 });
  }

  const { supabase, user, caldeira } = await buscarCaldeira(id);
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!caldeira) {
    return NextResponse.json(
      { error: "Caldeira não encontrada." },
      { status: 404 }
    );
  }

  const dados = validation.data;
  const { data, error } = await supabase
    .from("leituras")
    .insert({
      caldeira_id: id,
      owner_id: caldeira.owner_id,
      registrado_por: user.id,
      temperatura: dados.temperatura,
      pressao: dados.pressao,
      nivel_agua: dados.nivelAgua ?? null,
      status: dados.statusOperacional ?? "normal",
      risco_falha: dados.riscoFalha ?? null,
    })
    .select("*")
    .single();

  if (error || !data) {
    console.error("Supabase boiler reading insert failed.", error);
    return NextResponse.json(
      { error: "Não foi possível salvar a leitura." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { leitura: mapLeitura(data as LeituraRow) },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}

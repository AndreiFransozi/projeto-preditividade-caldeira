import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { mapRegiao, type CaldeiraRegiaoRow } from "@/lib/supabase-mappers";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  // O RLS garante que só aparece caldeira que o usuário pode ver.
  const { data: caldeira, error } = await supabase
    .from("caldeiras")
    .select(
    "id, descricao_curta, numero_equipamento, caldeira_regioes(*), inspecoes(id, tipo_inspecao, empresa_inspecao, responsavel_tecnico, data_inspecao, numero_art, inspecao_regioes(id, tipo_regiao, codigo, nome, classe_conservacao, criticidade, espessura_atual_mm, espessura_minima_mm, vida_remanescente_anos, conduta_tecnica, inspecao_subregioes(*)))"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Supabase boiler region query failed.", error);
    return NextResponse.json(
      { error: "Não foi possível consultar os dados da caldeira." },
      { status: 500 }
    );
  }

  if (!caldeira) {
    return NextResponse.json(
      { error: "Caldeira não encontrada." },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      caldeira: {
        id: caldeira.id,
        nome: caldeira.descricao_curta || caldeira.numero_equipamento,
      },
      regioes: ((caldeira.caldeira_regioes ?? []) as CaldeiraRegiaoRow[]).map(
        mapRegiao
      ),
      inspecoes: caldeira.inspecoes ?? [],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

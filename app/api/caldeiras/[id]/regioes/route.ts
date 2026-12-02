import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { data: caldeira, error: caldeiraError } = await supabase
    .from("caldeiras")
    .select("id, descricao_curta, numero_equipamento")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (caldeiraError) {
    console.error("Boiler region query failed.");
    return NextResponse.json(
      { error: "Não foi possível consultar a caldeira." },
      { status: 500 }
    );
  }
  if (!caldeira) {
    return NextResponse.json({ error: "Caldeira não encontrada." }, { status: 404 });
  }

  const { data, error } = await supabase
    .from("caldeira_regioes")
    .select("*")
    .eq("caldeira_id", id)
    .eq("owner_id", user.id);

  if (error) {
    console.error("Region query failed.");
    return NextResponse.json(
      { error: "Não foi possível consultar as regiões." },
      { status: 500 }
    );
  }

  const regioes = (data ?? []).map((item) => ({
    id: item.id,
    codigo: item.code,
    nome: item.name,
    classe: Number(item.class),
    espessuraAtualMm:
      item.measured_thickness === null ? undefined : Number(item.measured_thickness),
    espessuraMinimaMm:
      item.min_thickness === null ? undefined : Number(item.min_thickness),
    taxaDesgasteMmAno:
      item.wear_rate === null ? undefined : Number(item.wear_rate),
    vidaRemanescenteAnos:
      item.remaining_life_years === null
        ? undefined
        : Number(item.remaining_life_years),
    ultimaInspecao: item.last_inspection_at ?? undefined,
    observacoes: item.notes ?? undefined,
    condutaTecnica: item.conduct ?? undefined,
  }));

  return NextResponse.json({
    caldeira: {
      id: caldeira.id,
      nome: caldeira.descricao_curta || caldeira.numero_equipamento,
    },
    regioes,
  });
}

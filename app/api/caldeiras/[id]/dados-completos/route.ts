import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const noStore = { "Cache-Control": "no-store" };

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
    return NextResponse.json(
      { error: "Você precisa entrar no sistema antes de consultar." },
      { status: 401, headers: noStore }
    );
  }

  const { data: caldeira, error } = await supabase
    .from("caldeiras")
    .select(
      "*, caldeira_combustiveis(*), caldeira_documentos(*), inspecoes(*, inspecao_regioes(*, inspecao_subregioes(*), inspecao_secoes(*)), inspecao_inspetores(inspetores(*)), inspecao_documentos(*))"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Supabase complete boiler data query failed.", error);
    return NextResponse.json(
      { error: "Não foi possível carregar os dados completos da caldeira." },
      { status: 500, headers: noStore }
    );
  }

  if (!caldeira) {
    return NextResponse.json(
      { error: "Caldeira não encontrada." },
      { status: 404, headers: noStore }
    );
  }

  return NextResponse.json({ caldeira }, { headers: noStore });
}
